# Marrylist — Backend Design (Supabase + PIX estático)

Date: 2026-07-13
Status: approved (revised: static PIX QR replaced AbacatePay — zero cost, family-trust model)
Depends on: `2026-07-13-wedding-gift-list-ui-design.md` (UI already implemented with mock data in `src/lib/gifts.ts`)

## Goal

Replace the mock data with a real backend: gifts stored in Supabase, PIX contributions via a statically generated BR Code (no gateway, no fees), physical-gift reservations persisted, and the couple's admin area protected by a shared password.

## Decisions

- **Database/API**: Supabase (Postgres). Reads use the Supabase JS client with the anon key (RLS allows public `SELECT` only). All writes go through Next.js **Server Actions** running with the `service_role` key — no client-side writes, so RLS stays read-only. (Server Actions replace the route handlers from the first draft: with no external webhook caller, every write originates from our own forms.)
- **PIX**: static **BR Code** (EMV payload) generated in-app for the couple's personal PIX key, with the chosen amount embedded. Zero cost — PIX between individuals is free by Banco Central rule. **Trust model**: the guest taps "Já fiz o PIX" and the contribution counts immediately; no gateway, no webhook, no manual approval. The couple reconciles against their bank statement if they ever care to. Chosen because the list is family-only at this point.
- **Admin auth**: single shared password compared server-side against `ADMIN_PASSWORD`; on success a signed httpOnly cookie is set. Admin pages and admin server actions check the cookie. No Supabase Auth.
- **Images**: Supabase Storage public bucket `gift-photos`; admin uploads via server action.

## Data model

```sql
create type gift_type as enum ('vaquinha', 'item');

create table gifts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  image_url text,
  type gift_type not null,
  goal_cents integer,        -- vaquinha only
  price_cents integer,       -- item only
  store_url text,            -- item only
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
```

- A vaquinha's `raised` = `sum(amount_cents)` of its contributions; count likewise. Computed in the read query, not stored.
- `reservations.gift_id unique` = one reservation per physical gift, enforced by the database.
- RLS: enabled on all tables; `anon` gets `SELECT` only. Public reads may expose guest names/messages — accepted for a family wedding site.

## Flows

### Contribute to a vaquinha (guest)
1. Guest picks/enters an amount, name, optional message on `/presente/[id]` → navigates to `/presente/[id]/pix?valor=<cents>&nome=<name>&msg=<message>`.
2. The PIX page (server component) builds the BR Code payload for `PIX_KEY` with the amount and renders it as a real QR image plus the copia-e-cola string (replacing the placeholder icon).
3. Guest pays in their bank app, taps **"Já fiz o PIX"** → server action inserts the contribution → redirect to `/obrigado`. The vaquinha total updates immediately.

### Reserve a physical gift (guest)
1. Guest fills name + optional message → server action inserts the reservation.
2. The unique constraint turns a double-reserve race into a friendly "esse presente acabou de ser reservado" error. On success, redirect to `/obrigado`.

### Admin (couple)
- Login form → server action compares password, sets signed httpOnly cookie (7-day expiry); wrong password shows an error.
- Gift CRUD via server actions (create with photo upload to Storage, delete). All guarded by the cookie; `/noivos` and `/noivos/novo` redirect to `/noivos/login` without it.
- Dashboard reads: same public read path plus contribution totals and reserver names.

## Pages affected

- `/` and `/presente/[id]`: swap `src/lib/gifts.ts` mock for Supabase reads (server components). Guest forms become real (name/message required where applicable).
- `/presente/[id]/pix`: real QR + copia-e-cola from the BR Code generator; "Já fiz o PIX" records the contribution.
- `/noivos/login`: real login.
- `/noivos`, `/noivos/novo`: real data, create and delete gifts.

## Environment

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
PIX_KEY                 # couple's PIX key (CPF/phone/email/random)
PIX_RECEIVER_NAME       # max 25 chars, shows in the guest's bank app
PIX_RECEIVER_CITY       # max 15 chars
ADMIN_PASSWORD
SESSION_SECRET
```

## Error handling

- Server actions validate inputs (amount > 0, name non-empty) and return field errors the form renders.
- Reservation conflict (23505 unique violation) → friendly error, not a crash.
- BR Code generator is pure and unit-tested against the canonical BACEN example vector (CRC16 included).

## Testing

- Unit (vitest): BR Code payload generation — canonical BACEN vector, amount field, CRC self-check.
- Manual E2E: contribute end-to-end scanning the QR with a real bank app (couple's own key), double-reservation shows the friendly error, admin login gate.

## Costs

R$ 0. No gateway, no monthly fee. Supabase free tier covers a single wedding easily.

## Out of scope

Multi-wedding support, e-mail notifications, payment verification/reconciliation, editing gifts (create + delete only for now), contribution moderation, Supabase Auth.

## Success criteria

A guest can contribute (QR renders with the right amount, confirmation updates the vaquinha total); a guest can reserve an item exactly once; the couple can log in, add/remove gifts with photos, and see totals — all persisted in Supabase, at zero transaction cost.
