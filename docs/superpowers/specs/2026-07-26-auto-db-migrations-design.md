# Automatic Database Migrations on Deploy — Design

**Date:** 2026-07-26
**Status:** Approved

## Problem

Schema changes are applied to the production Supabase database by hand (copy-pasting SQL), while the code that depends on them deploys automatically via Vercel's git integration. This is error-prone: a merged PR can go live against a database that is missing its schema changes (as happened with `client_token`).

## Decision

Adopt Supabase CLI migrations as the source of truth for the schema, applied automatically **during the Vercel production build**, before `next build` runs.

Vercel (not GitHub Actions) runs the migration because it serializes the pipeline: migrate → build → publish. If the migration fails, the deploy fails and the old code stays live. With GitHub Actions, the migration and the Vercel build would race in parallel pipelines.

## Design

### Migrations directory

- `supabase/migrations/<timestamp>_baseline.sql` — the current contents of `supabase/schema.sql` (post PR #6: `client_token` columns, RLS deny-by-default).
- `supabase/schema.sql` is deleted; the migrations directory becomes the source of truth.
- Future schema changes = a new timestamped `.sql` file in the same PR as the code that needs it.

### Vercel build

`vercel.json` (committed):

```json
{
  "buildCommand": "sh scripts/migrate-and-build.sh"
}
```

`scripts/migrate-and-build.sh`:

```sh
#!/bin/sh
set -e
if [ -n "$SUPABASE_DB_URL" ]; then
  npx supabase db push --db-url "$SUPABASE_DB_URL"
fi
npx next build
```

- `SUPABASE_DB_URL` is set **only in the Production environment** on Vercel. Preview builds don't have it, skip the migration, and never touch the production database.
- `supabase db push` applies only pending migrations, tracked in the `supabase_migrations.schema_migrations` table it manages.

### One-time setup (manual)

1. Add `SUPABASE_DB_URL` (the Postgres connection string) to Vercel, Production environment only.
2. Mark the baseline as already applied in production (the database already has this schema):
   `npx supabase migration repair --status applied <baseline_timestamp> --db-url "$SUPABASE_DB_URL"`

### Existing CI

The PR workflow's placeholder `Lint Supabase migrations` step (`npx supabase db lint`) is replaced: `db lint` needs a running local Supabase stack, which CI doesn't have. Instead, CI applies the migrations to a scratch Postgres service container with the same `supabase db push --db-url` command production uses, catching broken SQL before merge.

## Error handling

- Migration failure → build fails → previous deployment stays live. Fix forward with a new migration.
- Vercel instant rollback reverts code only, never the database. Mitigation is the standard practice of additive (expand/contract) migrations.

## Testing

- CI lint validates migration files on PRs.
- Verification of the pipeline: merge this PR, confirm the production build log shows `supabase db push` running (and no-op'ing, since the baseline is marked applied), and the site still works.

## Out of scope

- Staging/preview databases (Supabase branching).
- Automatic rollback of migrations.
- Rewriting historical schema changes as individual migrations — everything up to now is one baseline.
