# Marrylist Backend (Supabase + PIX estático) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the UI's mock data with Supabase persistence, free static-PIX contributions (BR Code), reservations, and a password-protected admin area.

**Architecture:** Server components read from Supabase with the anon key (RLS read-only); all writes are Next.js Server Actions using the service-role key. PIX is a locally generated EMV BR Code for the couple's personal key — no gateway, contributions count when the guest confirms.

**Tech Stack:** Next.js 16 (App Router, Server Actions), Supabase (`@supabase/supabase-js`), `qrcode` (QR rendering), vitest (unit tests), Tailwind v4 (already set up).

## Global Constraints

- All code, comments, and commit messages in English; UI copy in Portuguese (pt-BR).
- Commit messages: single-line Conventional Commits.
- Writes NEVER use the anon key; reads NEVER use the service-role key.
- Money is stored as integer cents (`*_cents`); the UI renders reais via the existing `brl()` helper.
- Spec: `docs/superpowers/specs/2026-07-13-backend-supabase-pix-design.md`.

---

### Task 1: Test harness + PIX BR Code generator

**Files:**
- Create: `src/lib/pix.ts`
- Test: `src/lib/pix.test.ts`
- Modify: `package.json` (add vitest + test script)

**Interfaces:**
- Produces: `pixPayload(opts: { key: string; name: string; city: string; amountCents?: number; txid?: string }): string` and `crc16(s: string): string`.

- [ ] **Step 1: Install vitest**

```bash
npm install -D vitest
```

Add to `package.json` scripts: `"test": "vitest run"`.

- [ ] **Step 2: Write the failing test**

```ts
// src/lib/pix.test.ts
import { describe, expect, it } from "vitest";
import { crc16, pixPayload } from "./pix";

// Canonical example from the BACEN PIX manual
const BACEN_VECTOR =
  "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000" +
  "5204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D";

describe("pixPayload", () => {
  it("matches the canonical BACEN example", () => {
    expect(
      pixPayload({
        key: "123e4567-e12b-12d1-a456-426655440000",
        name: "Fulano de Tal",
        city: "BRASILIA",
      })
    ).toBe(BACEN_VECTOR);
  });

  it("embeds the amount in reais with two decimals", () => {
    const p = pixPayload({ key: "a@b.com", name: "X", city: "Y", amountCents: 12345 });
    expect(p).toContain("5406123.45");
  });

  it("always ends with a valid CRC of itself", () => {
    const p = pixPayload({ key: "a@b.com", name: "X", city: "Y", amountCents: 100 });
    expect(p.slice(-4)).toBe(crc16(p.slice(0, -4)));
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run src/lib/pix.test.ts`
Expected: FAIL — cannot resolve `./pix`.

- [ ] **Step 4: Write the implementation**

```ts
// src/lib/pix.ts
function tlv(id: string, value: string) {
  return id + String(value.length).padStart(2, "0") + value;
}

export function crc16(s: string): string {
  let crc = 0xffff;
  for (const ch of s) {
    crc ^= ch.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function pixPayload({
  key,
  name,
  city,
  amountCents,
  txid = "***",
}: {
  key: string;
  name: string;
  city: string;
  amountCents?: number;
  txid?: string;
}): string {
  let p =
    tlv("00", "01") +
    tlv("26", tlv("00", "br.gov.bcb.pix") + tlv("01", key)) +
    tlv("52", "0000") +
    tlv("53", "986");
  if (amountCents) p += tlv("54", (amountCents / 100).toFixed(2));
  p +=
    tlv("58", "BR") +
    tlv("59", name.slice(0, 25)) +
    tlv("60", city.slice(0, 15)) +
    tlv("62", tlv("05", txid)) +
    "6304";
  return p + crc16(p);
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run src/lib/pix.test.ts`
Expected: 3 passed.

- [ ] **Step 6: Commit**

```bash
git add src/lib/pix.ts src/lib/pix.test.ts package.json package-lock.json
git commit -m "feat(pix): add br code payload generator with vitest harness"
```

---

### Task 2: Supabase project setup + clients

**Files:**
- Create: `supabase/schema.sql`, `supabase/seed.sql`, `src/lib/supabase.ts`, `.env.example`
- Modify: `package.json` (dependency)

**Interfaces:**
- Produces: `supabasePublic()` (anon, reads) and `supabaseAdmin()` (service role, writes) from `src/lib/supabase.ts`.

- [ ] **Step 1: Install the client**

```bash
npm install @supabase/supabase-js
```

- [ ] **Step 2: Write the schema**

```sql
-- supabase/schema.sql
create type gift_type as enum ('vaquinha', 'item');

create table gifts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  image_url text,
  type gift_type not null,
  goal_cents integer,
  price_cents integer,
  store_url text,
  created_at timestamptz not null default now()
);

create table contributions (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references gifts(id) on delete cascade,
  guest_name text not null,
  message text not null default '',
  amount_cents integer not null check (amount_cents > 0),
  created_at timestamptz not null default now()
);

create table reservations (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null unique references gifts(id) on delete cascade,
  guest_name text not null,
  message text not null default '',
  created_at timestamptz not null default now()
);

alter table gifts enable row level security;
alter table contributions enable row level security;
alter table reservations enable row level security;

create policy "public read gifts" on gifts for select using (true);
create policy "public read contributions" on contributions for select using (true);
create policy "public read reservations" on reservations for select using (true);
```

- [ ] **Step 3: Write the seed (current mock data, cents)**

```sql
-- supabase/seed.sql
insert into gifts (name, description, image_url, type, goal_cents) values
('Lua de mel em Paris', 'Ajude a realizar o nosso sonho de conhecer Paris juntos. Cada contribuição nos leva mais perto da Torre Eiffel!', 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&q=80', 'vaquinha', 800000),
('Nossa cozinha nova', 'Queremos montar a cozinha dos nossos sonhos para receber vocês em casa.', 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&q=80', 'vaquinha', 500000);

insert into gifts (name, description, image_url, type, price_cents, store_url) values
('Jogo de panelas', 'Um jogo de panelas de inox para os nossos primeiros jantares em casa. Ao reservar, esse presente fica no seu nome e você o entrega como preferir.', 'https://images.unsplash.com/photo-1584990347449-a2d4c2c044ea?w=800&q=80', 'item', 45000, 'https://amazon.com.br/jogo-panelas-inox'),
('Air fryer', 'Para os jantares rápidos de quarta-feira.', 'https://images.unsplash.com/photo-1626074353765-517a681e40be?w=800&q=80', 'item', 62000, 'https://amazon.com.br/air-fryer');
```

- [ ] **Step 4: Write the clients**

```ts
// src/lib/supabase.ts
import { createClient } from "@supabase/supabase-js";

export function supabasePublic() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// Server-only: service role bypasses RLS. Never import in client components.
export function supabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
```

- [ ] **Step 5: Write `.env.example`**

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
PIX_KEY=
PIX_RECEIVER_NAME=
PIX_RECEIVER_CITY=
ADMIN_PASSWORD=
SESSION_SECRET=
```

- [ ] **Step 6: Manual setup (requires the user's Supabase account)**

1. Create a Supabase project, run `supabase/schema.sql` then `supabase/seed.sql` in the SQL editor.
2. Create a **public** Storage bucket named `gift-photos`.
3. Copy URL/keys into `.env.local` (from `.env.example`); set `PIX_KEY`, `PIX_RECEIVER_NAME` (≤25 chars), `PIX_RECEIVER_CITY` (≤15 chars), `ADMIN_PASSWORD`, `SESSION_SECRET` (random string).

- [ ] **Step 7: Verify and commit**

Run: `npx tsc --noEmit` — expected: clean.

```bash
git add supabase src/lib/supabase.ts .env.example package.json package-lock.json
git commit -m "feat(db): add supabase schema, seed, and clients"
```

---

### Task 3: Read path — replace mock data

**Files:**
- Modify: `src/lib/gifts.ts` (drop mock array, keep types/helpers), `src/app/page.tsx`, `src/app/presente/[id]/page.tsx`, `src/app/presente/[id]/pix/page.tsx`, `src/app/noivos/page.tsx`
- Create: `src/lib/data.ts`

**Interfaces:**
- Consumes: `supabasePublic()` from Task 2.
- Produces: `fetchGifts(): Promise<Gift[]>`, `fetchGift(id: string): Promise<Gift | null>` in `src/lib/data.ts`. `Gift` keeps its current shape (values in reais) plus `contributions?: number`.

- [ ] **Step 1: Trim `src/lib/gifts.ts`**

Keep `Gift` type, `couple`, `brl()`. Delete the `gifts` array. `Gift` stays in reais — conversion from cents happens in `data.ts`.

- [ ] **Step 2: Write the data layer**

```ts
// src/lib/data.ts
import { supabasePublic } from "./supabase";
import type { Gift } from "./gifts";

type Row = {
  id: string;
  name: string;
  description: string;
  image_url: string | null;
  type: "vaquinha" | "item";
  goal_cents: number | null;
  price_cents: number | null;
  store_url: string | null;
  contributions: { amount_cents: number }[];
  reservations: { guest_name: string }[];
};

const SELECT = "*, contributions(amount_cents), reservations(guest_name)";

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
    reservedBy: r.reservations[0]?.guest_name,
  };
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
  if (error) throw error;
  return data ? toGift(data as Row) : null;
}
```

- [ ] **Step 3: Update the pages**

- `src/app/page.tsx`: it is a client component (filters). Split: page becomes a server component that calls `await fetchGifts()` and renders a new `<GiftGrid gifts={gifts} />` client component (`src/app/gift-grid.tsx`) containing the current filter + grid JSX unchanged.
- `src/app/presente/[id]/page.tsx` and `pix/page.tsx`: replace `gifts.find(...)` with `await fetchGift(id)`; `notFound()` when null.
- `src/app/noivos/page.tsx`: replace `gifts` import with `await fetchGifts()`; stats math unchanged.
- Where `g.image` may be `""`, render a `bg-[var(--accent-soft)]` div instead of `<img>`.

- [ ] **Step 4: Verify**

Run: `npm run build` — expected: clean. Then `npm run dev` and open `/` — seeded gifts render with zero raised.

- [ ] **Step 5: Commit**

```bash
git add -A src
git commit -m "feat(data): read gifts from supabase instead of mocks"
```

---

### Task 4: Contribution flow (vaquinha → QR → confirm)

**Files:**
- Create: `src/app/presente/[id]/actions.ts`, `src/app/presente/[id]/contribute-form.tsx`
- Modify: `src/app/presente/[id]/page.tsx`, `src/app/presente/[id]/amount-picker.tsx` (absorbed into contribute-form), `src/app/presente/[id]/pix/page.tsx`
- Test: covered by Task 1 unit tests + manual E2E

**Interfaces:**
- Consumes: `pixPayload` (Task 1), `supabaseAdmin` (Task 2), `fetchGift` (Task 3).
- Produces: server action `confirmContribution(formData: FormData): Promise<void>` reading `giftId`, `amountCents`, `guestName`, `message`.

- [ ] **Step 1: Install QR renderer**

```bash
npm install qrcode && npm install -D @types/qrcode
```

- [ ] **Step 2: Vaquinha form → PIX page navigation**

`contribute-form.tsx` (client): amount chips + free-amount input (reais, converted to cents) + name + message; submit navigates with `router.push` to `/presente/${id}/pix?valor=${cents}&nome=${encodeURIComponent(name)}&msg=${encodeURIComponent(message)}`. Validates amount > 0 and name non-empty before navigating. Replaces `AmountPicker` + the static fields on the vaquinha branch of the detail page (item branch untouched here).

- [ ] **Step 3: Real PIX page**

```tsx
// src/app/presente/[id]/pix/page.tsx — core changes
import QRCode from "qrcode";
import { pixPayload } from "@/lib/pix";
import { confirmContribution } from "../actions";

// inside the component, after fetching the gift:
const { valor, nome, msg } = await searchParams; // Promise in Next 16
const amountCents = Number(valor);
if (!Number.isInteger(amountCents) || amountCents <= 0 || !nome) notFound();

const payload = pixPayload({
  key: process.env.PIX_KEY!,
  name: process.env.PIX_RECEIVER_NAME!,
  city: process.env.PIX_RECEIVER_CITY!,
  amountCents,
});
const qrDataUrl = await QRCode.toDataURL(payload, { margin: 1, width: 360 });
```

Render `<img src={qrDataUrl} className="h-[180px] w-[180px]" alt="QR code PIX" />` in place of the placeholder icon, the full `payload` string in the copia-e-cola box (client `CopyButton` with `navigator.clipboard.writeText`), the real amount `brl(amountCents / 100, true)`, and the confirm button as a form:

```tsx
<form action={confirmContribution}>
  <input type="hidden" name="giftId" value={gift.id} />
  <input type="hidden" name="amountCents" value={amountCents} />
  <input type="hidden" name="guestName" value={nome} />
  <input type="hidden" name="message" value={msg ?? ""} />
  <Button type="submit">Já fiz o PIX</Button>
</form>
```

(`Button` gains `type="submit"` support — it already accepts `type`.)

- [ ] **Step 4: The action**

```ts
// src/app/presente/[id]/actions.ts
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase";

export async function confirmContribution(formData: FormData) {
  const giftId = String(formData.get("giftId") ?? "");
  const amountCents = Number(formData.get("amountCents"));
  const guestName = String(formData.get("guestName") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (!giftId || !guestName || !Number.isInteger(amountCents) || amountCents <= 0) {
    throw new Error("Invalid contribution");
  }
  const { error } = await supabaseAdmin().from("contributions").insert({
    gift_id: giftId,
    guest_name: guestName,
    message,
    amount_cents: amountCents,
  });
  if (error) throw error;
  revalidatePath("/");
  redirect("/obrigado");
}
```

- [ ] **Step 5: Verify**

`npm run build` clean. Manual: contribute R$ 1 to a seeded vaquinha with your own key — QR scans in a bank app with the right amount; "Já fiz o PIX" lands on `/obrigado` and `/` shows the updated total.

- [ ] **Step 6: Commit**

```bash
git add -A src package.json package-lock.json
git commit -m "feat(pix): real qr code and contribution recording"
```

---

### Task 5: Reservation flow (item físico)

**Files:**
- Create: `src/app/presente/[id]/reserve-form.tsx`
- Modify: `src/app/presente/[id]/actions.ts`, `src/app/presente/[id]/page.tsx`

**Interfaces:**
- Consumes: `supabaseAdmin` (Task 2).
- Produces: server action `reserveGift(prevState: { error: string } | null, formData: FormData): Promise<{ error: string } | never>` reading `giftId`, `guestName`, `message`.

- [ ] **Step 1: The action (unique-violation → friendly error)**

```ts
// append to src/app/presente/[id]/actions.ts
export async function reserveGift(
  _prev: { error: string } | null,
  formData: FormData
) {
  const giftId = String(formData.get("giftId") ?? "");
  const guestName = String(formData.get("guestName") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (!giftId || !guestName) return { error: "Preencha seu nome." };
  const { error } = await supabaseAdmin().from("reservations").insert({
    gift_id: giftId,
    guest_name: guestName,
    message,
  });
  if (error?.code === "23505") {
    return { error: "Esse presente acabou de ser reservado por outra pessoa." };
  }
  if (error) throw error;
  revalidatePath("/");
  redirect("/obrigado");
}
```

- [ ] **Step 2: The form**

```tsx
// src/app/presente/[id]/reserve-form.tsx
"use client";

import { useActionState } from "react";
import { reserveGift } from "./actions";
import { Button, Field } from "@/components/ui";

export function ReserveForm({ giftId }: { giftId: string }) {
  const [state, action] = useActionState(reserveGift, null);
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="giftId" value={giftId} />
      <Field name="guestName" label="Seu nome" placeholder="Como devemos te chamar?" />
      <Field name="message" label="Mensagem para os noivos (opcional)" placeholder="Deixe um recadinho carinhoso" />
      {state?.error && (
        <p className="text-sm text-[var(--accent)]">{state.error}</p>
      )}
      <Button type="submit">Reservar este presente</Button>
    </form>
  );
}
```

`Field` in `src/components/ui.tsx` gains an optional `name` prop passed to the `<input>`. Reserved gifts (`gift.reservedBy` set) render "Reservado por {nome}" instead of the form.

- [ ] **Step 3: Verify**

`npm run build` clean. Manual: reserve an item; reserving it again from another tab shows the friendly error; dashboard shows the reserver.

- [ ] **Step 4: Commit**

```bash
git add -A src
git commit -m "feat(reservations): persist reservations with double-booking guard"
```

---

### Task 6: Admin session (shared password)

**Files:**
- Create: `src/lib/session.ts`, `src/app/noivos/login/actions.ts`
- Modify: `src/app/noivos/login/page.tsx`
- Test: `src/lib/session.test.ts`

**Interfaces:**
- Produces: `sessionToken(secret): string`, `isValidSession(token, secret): boolean`, cookie name constant `SESSION_COOKIE = "ml_session"`; server action `login(prevState, formData)`.

- [ ] **Step 1: Write the failing test**

```ts
// src/lib/session.test.ts
import { describe, expect, it } from "vitest";
import { isValidSession, sessionToken } from "./session";

describe("session", () => {
  it("accepts its own token", () => {
    expect(isValidSession(sessionToken("s3cret"), "s3cret")).toBe(true);
  });
  it("rejects a forged or missing token", () => {
    expect(isValidSession("forged", "s3cret")).toBe(false);
    expect(isValidSession(undefined, "s3cret")).toBe(false);
    expect(isValidSession(sessionToken("other"), "s3cret")).toBe(false);
  });
});
```

Run: `npx vitest run src/lib/session.test.ts` — expected: FAIL (module missing).

- [ ] **Step 2: Implement**

```ts
// src/lib/session.ts
import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "ml_session";

export function sessionToken(secret: string): string {
  return createHmac("sha256", secret).update("admin").digest("hex");
}

export function isValidSession(
  token: string | undefined,
  secret: string
): boolean {
  if (!token) return false;
  const expected = Buffer.from(sessionToken(secret));
  const actual = Buffer.from(token);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
```

Run: `npx vitest run` — expected: all tests pass.

- [ ] **Step 3: Login action + page wiring**

```ts
// src/app/noivos/login/actions.ts
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, sessionToken } from "@/lib/session";

export async function login(_prev: { error: string } | null, formData: FormData) {
  if (formData.get("password") !== process.env.ADMIN_PASSWORD) {
    return { error: "Senha incorreta." };
  }
  (await cookies()).set(SESSION_COOKIE, sessionToken(process.env.SESSION_SECRET!), {
    httpOnly: true,
    secure: true,
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
  redirect("/noivos");
}
```

`login/page.tsx` becomes a client component using `useActionState(login, null)`, with `name="password"` on the Field and the error rendered like the reserve form.

- [ ] **Step 4: Verify + commit**

`npm run build` clean; wrong password shows error, right one lands on `/noivos`.

```bash
git add -A src
git commit -m "feat(auth): shared-password admin session"
```

---

### Task 7: Admin gate + gift CRUD

**Files:**
- Create: `src/app/noivos/(private)/layout.tsx`, `src/app/noivos/(private)/actions.ts`
- Move: `src/app/noivos/page.tsx` → `src/app/noivos/(private)/page.tsx`; `src/app/noivos/novo/page.tsx` → `src/app/noivos/(private)/novo/page.tsx` (login stays outside the group)
- Modify: the moved pages

**Interfaces:**
- Consumes: `isValidSession`, `SESSION_COOKIE` (Task 6), `supabaseAdmin` (Task 2), `fetchGifts` (Task 3).
- Produces: server actions `createGift(formData)`, `deleteGift(formData)` (reads `giftId`).

- [ ] **Step 1: The gate**

```tsx
// src/app/noivos/(private)/layout.tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isValidSession, SESSION_COOKIE } from "@/lib/session";

export default async function PrivateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isValidSession(token, process.env.SESSION_SECRET!)) {
    redirect("/noivos/login");
  }
  return <>{children}</>;
}
```

- [ ] **Step 2: The actions**

```ts
// src/app/noivos/(private)/actions.ts
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isValidSession, SESSION_COOKIE } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase";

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
  const amount = Math.round(Number(String(formData.get("amount") ?? "0").replace(",", ".")) * 100);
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

- [ ] **Step 3: Wire the pages**

- `novo/page.tsx`: wrap fields in `<form action={createGift}>`; add `name` attributes (`name`, `amount`, `storeUrl`, `description`, `photo` — photo button becomes `<input type="file" name="photo" accept="image/*" />` styled as the current upload area); the type toggle sets a hidden `type` input from its `useState`.
- `(private)/page.tsx` dashboard rows: add a small trash `<form action={deleteGift}>` button (`Trash2` icon) beside the chevron, with hidden `giftId`.

- [ ] **Step 4: Verify**

`npm run build` clean. Manual: `/noivos` without cookie redirects to login; create a gift with photo (appears on `/` with image); delete it (gone from both).

- [ ] **Step 5: Commit**

```bash
git add -A src
git commit -m "feat(admin): session gate and gift create/delete"
```

---

### Task 8: Final verification pass

**Files:** none new.

- [ ] **Step 1: Full test + build**

Run: `npm run test && npm run lint && npm run build` — all clean.

- [ ] **Step 2: E2E walkthrough (dev server, seeded data)**

1. `/` lists gifts with real totals; filters work.
2. Vaquinha: choose amount → PIX page shows QR (scan with a bank app: right key, right amount) → "Já fiz o PIX" → `/obrigado` → total updated on `/`.
3. Item: "Onde comprar" opens the store; reserve; second reserve attempt errors politely; card shows "Reservado".
4. Admin: gate, login, stats match, create gift with photo, delete gift.

- [ ] **Step 3: Commit any fixes**

Each fix as its own conventional commit.
