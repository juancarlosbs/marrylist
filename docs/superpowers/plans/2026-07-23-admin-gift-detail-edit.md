# Admin Gift Detail & Edit Screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the couple tap a gift on `/noivos` to see its full details and donor list, and edit its fields from there.

**Architecture:** Two new routes under the existing `/noivos/(private)` admin area — `presente/[id]` (detail, server component) and `presente/[id]/editar` (edit, server page + client form). Both reuse and lightly extend the existing shared UI kit (`src/components/ui.tsx`) and the existing Supabase data/actions layers (`src/lib/data.ts`, `src/app/noivos/(private)/actions.ts`), following the exact patterns already used by the public gift page and the "add gift" form.

**Tech Stack:** Next.js 16 (App Router, Server Actions), React 19, Supabase JS client, Tailwind v4 (CSS-var based theme, no component library), vitest for unit tests, lucide-react icons.

**Design reference:** `docs/superpowers/specs/2026-07-23-admin-gift-detail-edit-design.md` and the approved Pencil mockups (`Admin - Gift Detail`, `Admin - Gift Detail (Item)`, `Admin - Edit Gift`, `Admin - Edit Gift (Item)` frames in the project's `.pen` file).

## Global Constraints

- All code, comments, commit messages in English; commit messages are single-line Conventional Commits (`type(scope): description`).
- This repo has **no component/page/integration test harness** (no React Testing Library, no jsdom test setup) — the only existing test convention is vitest unit tests for pure functions in `src/lib/*` (see `src/lib/session.test.ts`, `src/lib/rate-limit.test.ts`, `src/lib/pix.test.ts`). Tasks that add pure logic get real TDD steps. Tasks that touch Server Components, Server Actions, or Supabase queries are verified with `npx tsc --noEmit`, `npm run lint`, and a manual dev-server walkthrough instead — introducing a new test harness for this feature would be scope creep beyond what's asked.
- Follow existing file conventions exactly: Tailwind classes with `var(--token)` colors (no new design tokens), Server Components by default, `"use client"` only where interactivity requires it, Server Actions with `"use server"` + `assertAdmin()` guard.
- Don't touch `deleteGift`, `fetchGifts`, `fetchGift`, or the public `/presente/[id]` page's behavior beyond the one mechanical `StatusPill` extraction called out in Task 5.

---

## File Structure

**New files:**
- `src/lib/money.ts` — `parseAmountToCents` / `formatAmountInput`, shared by create and update gift actions and by the edit form's pre-filled amount.
- `src/lib/money.test.ts` — unit tests for the above.
- `src/lib/gifts.test.ts` — unit test for the new `formatDonorDate` helper.
- `src/app/noivos/(private)/presente/[id]/page.tsx` — admin gift detail screen.
- `src/app/noivos/(private)/presente/[id]/editar/page.tsx` — edit screen (server component, fetches the gift).
- `src/app/noivos/(private)/presente/[id]/editar/edit-gift-form.tsx` — edit form (client component, pre-filled, submits to `updateGift`).

**Modified files:**
- `src/lib/gifts.ts` — add `Donor` type and `formatDonorDate`.
- `src/lib/data.ts` — broaden the shared `SELECT`/`Row` to include donor fields, add `toDonors` and `fetchGiftWithDonors`.
- `src/components/ui.tsx` — add `StatusPill` and `DonorRow`; extend `BackNav` with an optional right-side `action` slot; extend `Field` with an optional `defaultValue`.
- `src/app/presente/[id]/page.tsx` — swap its inline reserved/available pill markup for the new `StatusPill` (dedupe, no behavior change).
- `src/app/noivos/(private)/actions.ts` — refactor `createGift`'s amount parsing to use `parseAmountToCents`; add `updateGift`.
- `src/app/noivos/(private)/page.tsx` — point each gift row's link at `/noivos/presente/${g.id}` instead of the public `/presente/${g.id}`.

---

### Task 1: Shared money parsing/formatting helpers

**Files:**
- Create: `src/lib/money.ts`
- Test: `src/lib/money.test.ts`

**Interfaces:**
- Produces: `parseAmountToCents(input: string): number`, `formatAmountInput(reais: number): string` — used by Task 2 (`createGift`), Task 8 (`updateGift`), and Task 9 (edit form's pre-filled amount field).

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/money.test.ts
import { describe, expect, it } from "vitest";
import { formatAmountInput, parseAmountToCents } from "./money";

describe("parseAmountToCents", () => {
  it("parses a comma-decimal amount into cents", () => {
    expect(parseAmountToCents("50,00")).toBe(5000);
  });
  it("parses a dot-decimal amount into cents", () => {
    expect(parseAmountToCents("50.00")).toBe(5000);
  });
  it("parses a whole-number amount into cents", () => {
    expect(parseAmountToCents("8000")).toBe(800000);
  });
  it("returns 0 for empty input", () => {
    expect(parseAmountToCents("")).toBe(0);
  });
});

describe("formatAmountInput", () => {
  it("formats reais as a comma-decimal string", () => {
    expect(formatAmountInput(8000)).toBe("8000,00");
  });
  it("formats fractional reais", () => {
    expect(formatAmountInput(450.5)).toBe("450,50");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/money.test.ts`
Expected: FAIL with something like "Cannot find module './money'".

- [ ] **Step 3: Write minimal implementation**

```ts
// src/lib/money.ts
export function parseAmountToCents(input: string): number {
  return Math.round(Number(input.replace(",", ".")) * 100);
}

export function formatAmountInput(reais: number): string {
  return reais.toFixed(2).replace(".", ",");
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/money.test.ts`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/money.ts src/lib/money.test.ts
git commit -m "feat(lib): add shared money parsing and formatting helpers"
```

---

### Task 2: Refactor `createGift` to use the shared money helper

**Files:**
- Modify: `src/app/noivos/(private)/actions.ts:1-45`

**Interfaces:**
- Consumes: `parseAmountToCents` from Task 1.

- [ ] **Step 1: Replace the inline parsing**

In `src/app/noivos/(private)/actions.ts`, add the import and replace the amount line inside `createGift`:

```ts
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isValidSession, SESSION_COOKIE } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase";
import { parseAmountToCents } from "@/lib/money";

async function assertAdmin() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isValidSession(token, process.env.SESSION_SECRET!)) {
    throw new Error("Unauthorized");
  }
}

export async function createGift(formData: FormData) {
  await assertAdmin();
  const type = formData.get("type") === "vaquinha" ? "vaquinha" : "item";
  const name = String(formData.get("name") ?? "").trim();
  const amount = parseAmountToCents(String(formData.get("amount") ?? "0"));
  if (!name || !(amount > 0)) throw new Error("Invalid gift");

  const admin = supabaseAdmin();
  let image_url: string | null = null;
  const photo = formData.get("photo") as File | null;
  if (photo && photo.size > 0) {
    const path = `${crypto.randomUUID()}-${photo.name}`;
    const { error } = await admin.storage.from("gift-photos").upload(path, photo);
    if (error) throw error;
    image_url = admin.storage.from("gift-photos").getPublicUrl(path).data.publicUrl;
  }

  const { error } = await admin.from("gifts").insert({
    name,
    description: String(formData.get("description") ?? "").trim(),
    image_url,
    type,
    goal_cents: type === "vaquinha" ? amount : null,
    price_cents: type === "item" ? amount : null,
    store_url: type === "item" ? String(formData.get("storeUrl") ?? "").trim() || null : null,
  });
  if (error) throw error;
  revalidatePath("/");
  redirect("/noivos");
}

export async function deleteGift(formData: FormData) {
  await assertAdmin();
  const { error } = await supabaseAdmin()
    .from("gifts")
    .delete()
    .eq("id", String(formData.get("giftId")));
  if (error) throw error;
  revalidatePath("/");
  revalidatePath("/noivos");
}
```

- [ ] **Step 2: Verify no regression**

Run: `npx tsc --noEmit`
Expected: no errors.

Run: `npm run lint`
Expected: no errors.

Manually: start `npm run dev`, go to `/noivos/novo`, create a test gift with amount `"25,00"`, confirm it appears on `/noivos` with the right value — same behavior as before the refactor.

- [ ] **Step 3: Commit**

```bash
git add src/app/noivos/\(private\)/actions.ts
git commit -m "refactor(noivos): reuse shared money parser in createGift"
```

---

### Task 3: Donor type and date formatter

**Files:**
- Modify: `src/lib/gifts.ts`
- Test: `src/lib/gifts.test.ts`

**Interfaces:**
- Produces: `Donor` type (`{ name: string; message: string; date: string; amount?: number }`), `formatDonorDate(iso: string): string` — used by Task 4 (`toDonors`), Task 6 (`DonorRow`).

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/gifts.test.ts
import { describe, expect, it } from "vitest";
import { formatDonorDate } from "./gifts";

describe("formatDonorDate", () => {
  it("formats an ISO date as day + Portuguese month name", () => {
    expect(formatDonorDate("2026-07-12T10:00:00.000Z")).toBe("12 de julho");
  });
  it("formats a single-digit day without leading zero", () => {
    expect(formatDonorDate("2026-01-05T10:00:00.000Z")).toBe("5 de janeiro");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/gifts.test.ts`
Expected: FAIL — `formatDonorDate` is not exported yet.

- [ ] **Step 3: Write minimal implementation**

Add to `src/lib/gifts.ts` (after the existing `brl` function):

```ts
export type Donor = {
  name: string;
  message: string;
  date: string;
  amount?: number;
};

export function formatDonorDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/gifts.test.ts`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/gifts.ts src/lib/gifts.test.ts
git commit -m "feat(lib): add Donor type and formatDonorDate helper"
```

---

### Task 4: Extend data layer to fetch donors alongside a gift

**Files:**
- Modify: `src/lib/data.ts`

**Interfaces:**
- Consumes: `Donor`, `formatDonorDate` from Task 3.
- Produces: `fetchGiftWithDonors(id: string): Promise<{ gift: Gift; donors: Donor[] } | null>` — used by Task 7 (admin detail page).

- [ ] **Step 1: Rewrite the file**

```ts
// src/lib/data.ts
import { supabasePublic } from "./supabase";
import { formatDonorDate, type Donor, type Gift } from "./gifts";

type Row = {
  id: string;
  name: string;
  description: string;
  image_url: string | null;
  type: "vaquinha" | "item";
  goal_cents: number | null;
  price_cents: number | null;
  store_url: string | null;
  contributions: {
    guest_name: string;
    message: string;
    amount_cents: number;
    created_at: string;
  }[];
  reservations: { guest_name: string; message: string; created_at: string } | null;
};

const SELECT =
  "*, contributions(guest_name, message, amount_cents, created_at), reservations(guest_name, message, created_at)";

function toGift(r: Row): Gift {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    image: r.image_url ?? "",
    type: r.type,
    goal: r.goal_cents != null ? r.goal_cents / 100 : undefined,
    raised: r.contributions.reduce((s, c) => s + c.amount_cents, 0) / 100,
    contributions: r.contributions.length,
    price: r.price_cents != null ? r.price_cents / 100 : undefined,
    storeUrl: r.store_url ?? undefined,
    reservedBy: r.reservations?.guest_name,
  };
}

function toDonors(r: Row): Donor[] {
  if (r.type === "vaquinha") {
    return r.contributions.map((c) => ({
      name: c.guest_name,
      message: c.message,
      date: formatDonorDate(c.created_at),
      amount: c.amount_cents / 100,
    }));
  }
  return r.reservations
    ? [
        {
          name: r.reservations.guest_name,
          message: r.reservations.message,
          date: formatDonorDate(r.reservations.created_at),
        },
      ]
    : [];
}

export async function fetchGifts(): Promise<Gift[]> {
  const { data, error } = await supabasePublic()
    .from("gifts")
    .select(SELECT)
    .order("created_at");
  if (error) throw error;
  return (data as Row[]).map(toGift);
}

export async function fetchGift(id: string): Promise<Gift | null> {
  const { data, error } = await supabasePublic()
    .from("gifts")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error?.code === "22P02") return null; // invalid uuid -> treat as not found
  if (error) throw error;
  return data ? toGift(data as Row) : null;
}

export async function fetchGiftWithDonors(
  id: string
): Promise<{ gift: Gift; donors: Donor[] } | null> {
  const { data, error } = await supabasePublic()
    .from("gifts")
    .select(SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error?.code === "22P02") return null;
  if (error) throw error;
  if (!data) return null;
  const row = data as Row;
  return { gift: toGift(row), donors: toDonors(row) };
}
```

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit`
Expected: no errors.

Manually: with `npm run dev` running and Supabase env vars configured, hit an existing gift's public page `/presente/[id]` and confirm it still renders correctly (proves `fetchGift`/`fetchGifts` still work after the `SELECT` change) — `fetchGiftWithDonors` itself gets exercised once Task 7 wires it into a page.

- [ ] **Step 3: Commit**

```bash
git add src/lib/data.ts
git commit -m "feat(lib): add fetchGiftWithDonors for the admin detail screen"
```

---

### Task 5: Extract `StatusPill` and reuse it on the public gift page

**Files:**
- Modify: `src/components/ui.tsx`
- Modify: `src/app/presente/[id]/page.tsx:39-55`

**Interfaces:**
- Produces: `StatusPill({ reserved: boolean })` — used by Task 7 (admin detail page) and this task's own consumer swap.

- [ ] **Step 1: Add the component**

Add to `src/components/ui.tsx` (after `ProgressBar`):

```tsx
export function StatusPill({ reserved }: { reserved: boolean }) {
  return (
    <span
      className={
        reserved
          ? "rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent)]"
          : "rounded-full bg-[var(--sage-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--sage-text)]"
      }
    >
      {reserved ? "Reservado" : "Disponível"}
    </span>
  );
}
```

- [ ] **Step 2: Use it on the public gift page**

In `src/app/presente/[id]/page.tsx`, add `StatusPill` to the import from `@/components/ui` and replace the inline pill:

```tsx
import { BackNav, ProgressBar, StatusPill } from "@/components/ui";
```

```tsx
        {!isVaquinha && (
          <div className="flex items-center gap-2.5">
            <span className="font-semibold text-[var(--accent)]">
              {brl(gift.price!)}
            </span>
            <StatusPill reserved={!!gift.reservedBy} />
          </div>
        )}
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit && npm run lint`
Expected: no errors.

Manually: visit `/presente/[id]` for an `item`-type gift, once reserved and once not — confirm the pill looks identical to before the change (same classes, same copy).

- [ ] **Step 4: Commit**

```bash
git add src/components/ui.tsx src/app/presente/\[id\]/page.tsx
git commit -m "refactor(ui): extract StatusPill component"
```

---

### Task 6: Add `DonorRow`, `BackNav` action slot, `Field` defaultValue

**Files:**
- Modify: `src/components/ui.tsx`

**Interfaces:**
- Consumes: `Donor` type from Task 3.
- Produces: `DonorRow({ donor: Donor })`, `BackNav({ title, href, action? })`, `Field({ label, placeholder, type?, name?, defaultValue? })` — used by Task 7 (detail page) and Task 9 (edit form).

- [ ] **Step 1: Extend `BackNav` with an optional right-side action**

Replace the existing `BackNav` in `src/components/ui.tsx`:

```tsx
export function BackNav({
  title,
  href = "/",
  action,
}: {
  title: string;
  href?: string;
  action?: React.ReactNode;
}) {
  return (
    <nav className="flex items-center justify-between gap-3 py-6">
      <div className="flex items-center gap-3">
        <Link href={href} aria-label="Voltar">
          <ArrowLeft className="h-[22px] w-[22px]" />
        </Link>
        <span className="text-[15px] font-semibold">{title}</span>
      </div>
      {action}
    </nav>
  );
}
```

- [ ] **Step 2: Extend `Field` with an optional `defaultValue`**

Replace the existing `Field` in `src/components/ui.tsx`:

```tsx
export function Field({
  label,
  placeholder,
  type = "text",
  name,
  defaultValue,
}: {
  label: string;
  placeholder: string;
  type?: string;
  name?: string;
  defaultValue?: string;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="text-[13px] font-medium">{label}</span>
      <input
        type={type}
        name={name}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="h-[50px] rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 text-sm placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
      />
    </label>
  );
}
```

- [ ] **Step 3: Add `DonorRow`**

Add to `src/components/ui.tsx` (after `StatusPill`), and add `Donor` to the existing `@/lib/gifts` import (`brl` is already imported there — extend that same import line):

```tsx
export function DonorRow({ donor }: { donor: Donor }) {
  const initial = donor.name.charAt(0).toUpperCase();
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-[var(--surface)] p-3.5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] font-heading text-[15px] font-semibold text-[var(--accent)]">
        {initial}
      </span>
      <div className="flex flex-1 flex-col gap-0.5">
        <span className="text-sm font-semibold">{donor.name}</span>
        {donor.message && (
          <span className="text-[13px] leading-snug text-[var(--text-secondary)]">
            {donor.message}
          </span>
        )}
        <span className="text-xs text-[var(--text-secondary)]">{donor.date}</span>
      </div>
      {donor.amount != null && (
        <span className="text-sm font-semibold text-[var(--accent)]">
          {brl(donor.amount)}
        </span>
      )}
    </div>
  );
}
```

`src/components/ui.tsx` doesn't import from `@/lib/gifts` yet — add this import line near the top, alongside the existing `next/link` and `lucide-react` imports:

```tsx
import { brl, type Donor } from "@/lib/gifts";
```

- [ ] **Step 4: Verify**

Run: `npx tsc --noEmit && npm run lint`
Expected: no errors. (`BackNav`'s existing callers — `/noivos/novo`, `/presente/[id]` — don't pass `action`, so they're unaffected; `Field`'s existing callers don't pass `defaultValue`, same.)

- [ ] **Step 5: Commit**

```bash
git add src/components/ui.tsx
git commit -m "feat(ui): add DonorRow, BackNav action slot, Field defaultValue"
```

---

### Task 7: Admin gift detail page

**Files:**
- Create: `src/app/noivos/(private)/presente/[id]/page.tsx`
- Modify: `src/app/noivos/(private)/page.tsx:56-57`

**Interfaces:**
- Consumes: `fetchGiftWithDonors` (Task 4), `BackNav`/`StatusPill`/`DonorRow`/`ProgressBar` (Tasks 5, 6).

- [ ] **Step 1: Create the detail page**

```tsx
// src/app/noivos/(private)/presente/[id]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { SquarePen } from "lucide-react";
import { brl } from "@/lib/gifts";
import { fetchGiftWithDonors } from "@/lib/data";
import { BackNav, DonorRow, ProgressBar, StatusPill } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminGiftPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await fetchGiftWithDonors(id);
  if (!result) notFound();
  const { gift, donors } = result;
  const isVaquinha = gift.type === "vaquinha";

  return (
    <div className="flex flex-col gap-5">
      <BackNav
        title="Presente"
        href="/noivos"
        action={
          <Link
            href={`/noivos/presente/${gift.id}/editar`}
            aria-label="Editar presente"
          >
            <SquarePen className="h-5 w-5" />
          </Link>
        }
      />

      {gift.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={gift.image}
          alt={gift.name}
          className="h-[190px] w-full rounded-[20px] object-cover"
        />
      ) : (
        <div className="h-[190px] w-full rounded-[20px] bg-[var(--accent-soft)]" />
      )}

      <div className="flex flex-col gap-1.5">
        <h1 className="font-heading text-[26px]">{gift.name}</h1>
        {!isVaquinha && (
          <div className="flex items-center gap-2.5">
            <span className="font-semibold text-[var(--accent)]">
              {brl(gift.price!)}
            </span>
            <StatusPill reserved={!!gift.reservedBy} />
          </div>
        )}
      </div>

      <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
        {gift.description}
      </p>

      {isVaquinha && (
        <div className="flex flex-col gap-2">
          <ProgressBar raised={gift.raised!} goal={gift.goal!} className="h-2" />
          <div className="flex justify-between text-[13px]">
            <span className="font-semibold text-[var(--accent)]">
              {brl(gift.raised!)} arrecadados
            </span>
            <span className="text-[var(--text-secondary)]">
              meta {brl(gift.goal!)}
            </span>
          </div>
        </div>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Doadores</h2>
          <span className="text-[13px] text-[var(--text-secondary)]">
            {donors.length}
          </span>
        </div>
        {donors.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            Ainda não há doadores.
          </p>
        ) : (
          donors.map((donor, i) => <DonorRow key={i} donor={donor} />)
        )}
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Point the dashboard list at the new admin route**

In `src/app/noivos/(private)/page.tsx`, change the gift row's `Link`:

```tsx
            <Link
              href={`/noivos/presente/${g.id}`}
              className="flex flex-1 items-center gap-3"
            >
```

(was `href={`/presente/${g.id}`}`)

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit && npm run lint`
Expected: no errors.

Manually: `npm run dev`, log into `/noivos`, click a `vaquinha` gift — confirm it opens `/noivos/presente/[id]` with photo, progress bar, and one `DonorRow` per contribution. Click an `item` gift — confirm price + status pill show instead of the progress bar, and either zero or one `DonorRow` (no amount shown) depending on whether it's reserved.

- [ ] **Step 4: Commit**

```bash
git add "src/app/noivos/(private)/presente/[id]/page.tsx" "src/app/noivos/(private)/page.tsx"
git commit -m "feat(noivos): add admin gift detail screen with donor list"
```

---

### Task 8: `updateGift` server action

**Files:**
- Modify: `src/app/noivos/(private)/actions.ts`

**Interfaces:**
- Consumes: `parseAmountToCents` (Task 1).
- Produces: `updateGift(formData: FormData): Promise<void>` — used by Task 9 (edit form).

- [ ] **Step 1: Add the action**

Append to `src/app/noivos/(private)/actions.ts` (after `deleteGift`):

```ts
export async function updateGift(formData: FormData) {
  await assertAdmin();
  const giftId = String(formData.get("giftId") ?? "");
  const type = formData.get("type") === "vaquinha" ? "vaquinha" : "item";
  const name = String(formData.get("name") ?? "").trim();
  const amount = parseAmountToCents(String(formData.get("amount") ?? "0"));
  if (!giftId || !name || !(amount > 0)) throw new Error("Invalid gift");

  const admin = supabaseAdmin();
  let image_url = String(formData.get("currentImageUrl") ?? "") || null;
  const photo = formData.get("photo") as File | null;
  if (photo && photo.size > 0) {
    const path = `${crypto.randomUUID()}-${photo.name}`;
    const { error } = await admin.storage.from("gift-photos").upload(path, photo);
    if (error) throw error;
    image_url = admin.storage.from("gift-photos").getPublicUrl(path).data.publicUrl;
  }

  const { error } = await admin
    .from("gifts")
    .update({
      name,
      description: String(formData.get("description") ?? "").trim(),
      image_url,
      goal_cents: type === "vaquinha" ? amount : null,
      price_cents: type === "item" ? amount : null,
      store_url:
        type === "item" ? String(formData.get("storeUrl") ?? "").trim() || null : null,
    })
    .eq("id", giftId);
  if (error) throw error;
  revalidatePath("/");
  revalidatePath("/noivos");
  revalidatePath(`/noivos/presente/${giftId}`);
  redirect(`/noivos/presente/${giftId}`);
}
```

- [ ] **Step 2: Verify**

Run: `npx tsc --noEmit && npm run lint`
Expected: no errors. (This action has no UI to drive yet — full manual verification happens in Task 9, once the edit form calls it.)

- [ ] **Step 3: Commit**

```bash
git add src/app/noivos/\(private\)/actions.ts
git commit -m "feat(noivos): add updateGift server action"
```

---

### Task 9: Edit gift page and form

**Files:**
- Create: `src/app/noivos/(private)/presente/[id]/editar/page.tsx`
- Create: `src/app/noivos/(private)/presente/[id]/editar/edit-gift-form.tsx`

**Interfaces:**
- Consumes: `fetchGift` (existing), `updateGift` (Task 8), `formatAmountInput` (Task 1), `Field`/`Button`/`BackNav` (existing + Task 6).

- [ ] **Step 1: Create the server page**

```tsx
// src/app/noivos/(private)/presente/[id]/editar/page.tsx
import { notFound } from "next/navigation";
import { fetchGift } from "@/lib/data";
import { BackNav } from "@/components/ui";
import { EditGiftForm } from "./edit-gift-form";

export const dynamic = "force-dynamic";

export default async function EditGiftPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const gift = await fetchGift(id);
  if (!gift) notFound();

  return (
    <div className="flex flex-col gap-5">
      <BackNav title="Editar presente" href={`/noivos/presente/${gift.id}`} />
      <EditGiftForm gift={gift} />
    </div>
  );
}
```

- [ ] **Step 2: Create the client form**

```tsx
// src/app/noivos/(private)/presente/[id]/editar/edit-gift-form.tsx
"use client";

import { useState } from "react";
import { Camera, Pencil } from "lucide-react";
import { Button, Field } from "@/components/ui";
import { formatAmountInput } from "@/lib/money";
import type { Gift } from "@/lib/gifts";
import { updateGift } from "@/app/noivos/(private)/actions";

export function EditGiftForm({ gift }: { gift: Gift }) {
  const [photoName, setPhotoName] = useState<string | null>(null);
  const amount = gift.type === "vaquinha" ? gift.goal : gift.price;
  const PhotoIcon = gift.image ? Pencil : Camera;

  return (
    <form action={updateGift} className="flex flex-col gap-5">
      <input type="hidden" name="giftId" value={gift.id} />
      <input type="hidden" name="type" value={gift.type} />
      <input type="hidden" name="currentImageUrl" value={gift.image} />

      <label className="relative flex h-[150px] cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-[20px] bg-[var(--accent-soft)]">
        <input
          type="file"
          name="photo"
          accept="image/*"
          className="sr-only"
          onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? null)}
        />
        {gift.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={gift.image}
            alt={gift.name}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <span
          className={`relative z-10 flex flex-col items-center gap-2 ${
            gift.image ? "text-white" : "text-[var(--accent)]"
          }`}
        >
          <PhotoIcon className="h-7 w-7" />
          <span className="text-[13px] font-medium">
            {photoName ?? (gift.image ? "Trocar foto" : "Adicionar foto")}
          </span>
        </span>
      </label>

      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">Tipo de presente</span>
        <div className="flex gap-1 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] p-1 opacity-60">
          {(
            [
              ["vaquinha", "Vaquinha"],
              ["item", "Item físico"],
            ] as const
          ).map(([key, label]) => (
            <span
              key={key}
              className={
                gift.type === key
                  ? "flex h-10 flex-1 items-center justify-center rounded-[10px] bg-[var(--accent)] text-[13px] font-semibold text-white"
                  : "flex h-10 flex-1 items-center justify-center rounded-[10px] text-[13px] text-[var(--text-secondary)]"
              }
            >
              {label}
            </span>
          ))}
        </div>
      </div>

      <Field label="Nome do presente" name="name" placeholder="Nome do presente" defaultValue={gift.name} />
      <Field
        label={gift.type === "vaquinha" ? "Meta da vaquinha" : "Preço"}
        name="amount"
        placeholder="R$ 0,00"
        defaultValue={formatAmountInput(amount ?? 0)}
      />
      {gift.type === "item" && (
        <Field
          label="Link da loja"
          name="storeUrl"
          placeholder="https://..."
          defaultValue={gift.storeUrl ?? ""}
        />
      )}

      <label className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">Descrição (opcional)</span>
        <textarea
          name="description"
          defaultValue={gift.description}
          className="h-24 resize-none rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-sm placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
      </label>

      <Button type="submit">Salvar alterações</Button>
    </form>
  );
}
```

- [ ] **Step 3: Verify**

Run: `npx tsc --noEmit && npm run lint`
Expected: no errors.

Manually, with `npm run dev` running:
1. Go to `/noivos`, open a gift's detail page, tap the pencil icon in the top right.
2. Confirm `/noivos/presente/[id]/editar` shows the current name, amount (as `1234,56`-style text), description, and — for `item` gifts — the store link, all pre-filled (not just placeholders).
3. Change the name and description, submit.
4. Confirm it redirects to `/noivos/presente/[id]` and shows the updated values.
5. Repeat for both a `vaquinha` gift and an `item` gift (the two Pencil-designed variants).

- [ ] **Step 4: Commit**

```bash
git add "src/app/noivos/(private)/presente/[id]/editar"
git commit -m "feat(noivos): add edit gift screen"
```

---

## Self-Review Notes

- **Spec coverage:** detail route ✅ (Task 7), edit route ✅ (Task 9), donor list for both gift types ✅ (Task 4 + 7), type-specific block (progress vs. price/status) ✅ (Task 7), edit form pre-fill incl. photo/"Trocar foto" ✅ (Task 9), type toggle locked on edit ✅ (Task 9, rendered as non-interactive spans), dashboard link retargeted ✅ (Task 7 step 2), `updateGift` action ✅ (Task 8), data layer extension ✅ (Task 4), out-of-scope items (delete-donor, type change, modals) — none implemented, consistent with spec.
- **Placeholder scan:** no TBD/TODO; every step has concrete code and exact commands.
- **Type consistency:** `Donor` (Task 3) is used identically in `toDonors` (Task 4) and `DonorRow` (Task 6); `parseAmountToCents`/`formatAmountInput` (Task 1) signatures match every call site in Tasks 2, 8, 9; `fetchGiftWithDonors` return shape (Task 4) matches its destructuring in Task 7.
