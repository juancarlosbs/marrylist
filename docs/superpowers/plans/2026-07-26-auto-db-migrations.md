# Automatic DB Migrations on Vercel Deploy — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Schema changes merged to `main` are applied to the production Supabase database automatically during the Vercel production build, before `next build`.

**Architecture:** `supabase/migrations/` (timestamped SQL files, starting with one baseline) becomes the schema source of truth. Vercel's `buildCommand` runs a small shell script that executes `supabase db push` when `SUPABASE_DB_URL` is set (Production env only), then builds. CI applies migrations to a scratch Postgres on every PR to catch broken SQL before merge.

**Tech Stack:** Supabase CLI (`supabase` npm devDependency), Vercel buildCommand via `vercel.json`, GitHub Actions Postgres service container.

**Spec:** `docs/superpowers/specs/2026-07-26-auto-db-migrations-design.md`

## Global Constraints

- Commit messages: single line, Conventional Commits (`type(scope): description`).
- All code/comments/docs in English.
- Work happens in the `.worktrees/feat+auto-db-migrations` worktree, branch `feat/auto-db-migrations`.
- Preview builds must never touch the production database: `SUPABASE_DB_URL` exists only in Vercel's Production environment, and the build script skips migration when it is unset.
- The migration command must be non-interactive (Vercel/CI have no TTY). If `supabase db push` prompts for confirmation, add its `--yes` flag; verify in Task 1 Step 3.

---

### Task 1: Baseline migration replaces schema.sql

**Files:**
- Create: `supabase/migrations/20260726000000_baseline.sql`
- Create: `supabase/config.toml`
- Delete: `supabase/schema.sql`

**Interfaces:**
- Produces: `supabase/migrations/` directory that `supabase db push --db-url <url>` can apply to an empty database; baseline version string `20260726000000` (used by Task 4's `migration repair`).

- [ ] **Step 1: Create the migrations dir and baseline file**

`supabase/migrations/20260726000000_baseline.sql` = the exact current contents of `supabase/schema.sql` (post PR #6 merge — must include `contributions.client_token uuid not null unique`, `reservations.client_token uuid not null default gen_random_uuid()`, and the RLS deny-by-default block with its explanatory comment). Copy the file verbatim:

```bash
mkdir -p supabase/migrations
git mv supabase/schema.sql supabase/migrations/20260726000000_baseline.sql
```

- [ ] **Step 2: Create minimal `supabase/config.toml`** (the CLI requires a project scaffold to locate migrations)

```toml
project_id = "marrylist"
```

- [ ] **Step 3: Verify the baseline applies to an empty database (this is the failing→passing test for this task)**

```bash
docker run --rm -d --name mig-test -p 54329:5432 -e POSTGRES_PASSWORD=postgres postgres:15
sleep 3
npx supabase db push --db-url "postgresql://postgres:postgres@localhost:54329/postgres"
```

Expected: CLI lists `20260726000000_baseline.sql` and applies it without error, non-interactively. If it prompts for confirmation, re-run with `--yes` and record that the flag is required (Tasks 2 and 3 must then include it). Re-run the same command a second time — expected: "Remote database is up to date" (idempotency proof). Then:

```bash
docker rm -f mig-test
```

- [ ] **Step 4: Commit**

```bash
git add supabase/ && git rm --cached supabase/schema.sql 2>/dev/null; git commit -m "feat(db): convert schema.sql to supabase baseline migration"
```

---

### Task 2: CI applies migrations to a scratch Postgres on PRs

**Files:**
- Modify: `.github/workflows/ci.yml` (replace the `Lint Supabase migrations` step; add a job-level Postgres service)

**Interfaces:**
- Consumes: `supabase/migrations/` from Task 1.

- [ ] **Step 1: Replace the placeholder lint step**

`npx supabase db lint` needs a running local Supabase stack, which CI doesn't have — replace it with a real apply against a service container (same command production uses). In `.github/workflows/ci.yml`, add to the `ci` job:

```yaml
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
        ports:
          - 54322:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 5s
          --health-timeout 5s
          --health-retries 10
```

and replace the `Lint Supabase migrations` step (keep its `if:` guard) with:

```yaml
      - name: Apply Supabase migrations to scratch db
        if: hashFiles('supabase/migrations/**') != ''
        run: npx supabase db push --db-url "postgresql://postgres:postgres@localhost:54322/postgres"
```

(Append `--yes` if Task 1 Step 3 showed the flag is required.)

- [ ] **Step 2: Verify workflow syntax**

Run: `npx yaml-lint .github/workflows/ci.yml 2>/dev/null || python3 -c "import yaml,sys; yaml.safe_load(open('.github/workflows/ci.yml'))"`
Expected: no error. (Full behavioral verification happens when the PR's CI runs in Task 5.)

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: apply supabase migrations to scratch postgres on prs"
```

---

### Task 3: Vercel build runs migrations before next build

**Files:**
- Create: `scripts/migrate-and-build.sh`
- Create: `vercel.json`
- Modify: `package.json` (add `supabase` devDependency, pinned so Vercel builds don't fetch an unpinned binary via npx)

**Interfaces:**
- Consumes: `supabase/migrations/` + `supabase/config.toml` from Task 1.
- Produces: build entrypoint used by Vercel; reads env var `SUPABASE_DB_URL` (set in Task 4).

- [ ] **Step 1: Add the Supabase CLI as a devDependency**

```bash
npm install --save-dev supabase
```

- [ ] **Step 2: Create `scripts/migrate-and-build.sh`**

```sh
#!/bin/sh
set -e
if [ -n "$SUPABASE_DB_URL" ]; then
  npx supabase db push --db-url "$SUPABASE_DB_URL"
fi
npx next build
```

(Append `--yes` to the push if Task 1 Step 3 showed it is required.) Make it executable: `chmod +x scripts/migrate-and-build.sh`.

- [ ] **Step 3: Create `vercel.json`**

```json
{
  "buildCommand": "sh scripts/migrate-and-build.sh"
}
```

- [ ] **Step 4: Verify both script paths locally**

Without the env var (preview-build path):
Run: `sh scripts/migrate-and-build.sh`
Expected: no supabase output, `next build` completes.

With the env var (production path), against a fresh scratch db:

```bash
docker run --rm -d --name mig-test -p 54329:5432 -e POSTGRES_PASSWORD=postgres postgres:15
sleep 3
SUPABASE_DB_URL="postgresql://postgres:postgres@localhost:54329/postgres" sh scripts/migrate-and-build.sh
docker rm -f mig-test
```

Expected: baseline applied, then `next build` completes.

- [ ] **Step 5: Commit**

```bash
git add scripts/migrate-and-build.sh vercel.json package.json package-lock.json
git commit -m "feat(deploy): run supabase migrations before next build on vercel"
```

---

### Task 4: One-time production setup (Vercel env var + baseline repair)

**Files:** none (operational task; needs the production Postgres connection string from the user — the **direct/session** connection string, not the transaction-mode pooler, which doesn't support DDL reliably).

**Interfaces:**
- Consumes: baseline version `20260726000000` from Task 1.
- Produces: `SUPABASE_DB_URL` env var in Vercel Production; baseline marked applied in prod's `supabase_migrations.schema_migrations`.

- [ ] **Step 1: Link the repo to the Vercel project**

Run: `vercel link` (pick the existing `marrylist` project).
Expected: `.vercel/project.json` created (already gitignored via `.vercel`).

- [ ] **Step 2: Add the env var to Production only**

Run: `vercel env add SUPABASE_DB_URL production` and paste the direct connection string when prompted.
Verify: `vercel env ls` shows `SUPABASE_DB_URL` with target `Production` only.

- [ ] **Step 3: Mark the baseline as already applied in production**

The prod database already has this schema; without this, the first deploy would try to re-create existing tables and fail.

```bash
npx supabase migration repair --status applied 20260726000000 --db-url "<same connection string>"
```

Verify: `npx supabase migration list --db-url "<same connection string>"` shows `20260726000000` as applied on remote.

---

### Task 5: PR, merge, and production verification

**Files:** none.

- [ ] **Step 1: Push the branch and open a PR**

```bash
git -c credential.helper='!gh auth git-credential' push https://github.com/juancarlosbs/marrylist.git feat/auto-db-migrations
gh pr create --head feat/auto-db-migrations --base main --title "feat(deploy): automatic db migrations on vercel production build" --body "Schema source of truth moves to supabase/migrations (baseline = current schema). Vercel production builds run 'supabase db push' before 'next build' via scripts/migrate-and-build.sh + vercel.json; preview builds skip it (no SUPABASE_DB_URL). CI applies migrations to a scratch Postgres on PRs. Design: docs/superpowers/specs/2026-07-26-auto-db-migrations-design.md"
```

- [ ] **Step 2: Confirm CI is green** — in particular the new `Apply Supabase migrations to scratch db` step actually ran (not skipped).

Run: `gh pr checks <pr-number> --watch`

- [ ] **Step 3: After user merges, verify the production build**

Run: `vercel inspect --logs $(vercel ls --prod --yes 2>/dev/null | head -2 | tail -1) 2>&1 | grep -i -A2 supabase` (or check the Vercel dashboard build log).
Expected: log shows `supabase db push` ran and reported "Remote database is up to date" (baseline was repaired as applied in Task 4), then `next build`.

- [ ] **Step 4: Remove the worktree after merge**

```bash
git worktree remove .worktrees/feat+auto-db-migrations
```
