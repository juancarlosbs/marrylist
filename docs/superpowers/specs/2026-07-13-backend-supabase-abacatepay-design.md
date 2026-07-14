# Marrylist — Backend Design (Supabase + AbacatePay)

Date: 2026-07-13
Status: pending user review
Depends on: `2026-07-13-wedding-gift-list-ui-design.md` (UI already implemented with mock data in `src/lib/gifts.ts`)

## Goal

Replace the mock data with a real backend: gifts stored in Supabase, PIX contributions confirmed automatically via AbacatePay webhooks, physical-gift reservations persisted, and the couple's admin area protected by a shared password.

## Decisions

- **Database/API**: Supabase (Postgres). Reads go through the Supabase JS client with the anon key (RLS allows public `SELECT` only). All writes go through Next.js route handlers running on the server with the `service_role` key — no client-side writes, so RLS stays read-only.
- **PIX**: AbacatePay. R$ 0,80 per received PIX, no monthly fee. Withdrawals R$ 0,80 each (first 20/month, R$ 2,50 after, R$ 3,50 minimum). Confirmation is automatic via webhook. The AbacatePay account will be opened under the couple's **CPF**, so withdrawals go straight to their personal (PF) bank account via a same-ownership CPF PIX key. If PF signup is rejected during production-mode document approval, fallback is a static BR Code QR with manual approval (out of scope for this spec).
- **Admin auth**: single shared password (matches the login screen). Compared server-side against `ADMIN_PASSWORD` env var; on success a signed, httpOnly session cookie is set. Admin route handlers and `/noivos*` pages check the cookie. No Supabase Auth.
- **Images**: Supabase Storage public bucket `gift-photos`; admin uploads via route handler.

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
  status text not null default 'pending' check (status in ('pending', 'paid')),
  abacatepay_billing_id text unique,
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

- A vaquinha's `raised` = `sum(amount_cents) where status = 'paid'`; contribution count likewise. Computed in the read query, not stored.
- `reservations.gift_id unique` = one reservation per physical gift, enforced by the database.
- RLS: enabled on all tables; public (`anon`) gets `SELECT` only. Guest `pending` contributions are inserted server-side. Public reads may expose guest names/messages — accepted for a wedding site.

## Flows

### Contribute to a vaquinha (guest)
1. Guest picks/enters an amount, name, optional message → `POST /api/contributions` `{ giftId, amountCents, guestName, message }`.
2. Handler validates input, creates an AbacatePay PIX QR charge (API `pixQrCode`), inserts a `pending` contribution with the returned billing id, and responds with the QR image + copia-e-cola string.
3. PIX page renders the real QR/copia-e-cola (replacing the placeholder icon) and polls `GET /api/contributions/:id` every few seconds.
4. AbacatePay calls `POST /api/webhooks/abacatepay` when the PIX is paid. Handler verifies the webhook secret, marks the contribution `paid`.
5. When polling sees `paid`, the page redirects to `/obrigado`. "Já fiz o PIX" remains as a manual exit that goes to `/obrigado` without changing status.

### Reserve a physical gift (guest)
1. `POST /api/reservations` `{ giftId, guestName, message }`.
2. Handler inserts; the unique constraint turns a double-reserve race into a friendly "esse presente acabou de ser reservado" error. Redirect to `/obrigado`.

### Admin (couple)
- `POST /api/admin/login` `{ password }` → sets signed httpOnly cookie (7-day expiry); wrong password returns 401.
- Gift CRUD: `POST/PATCH/DELETE /api/admin/gifts[/:id]`, photo upload to Supabase Storage. All guarded by the cookie.
- Dashboard reads: same public read path plus pending/paid breakdown per gift and reserver names (already public data).

## Pages affected

- `/` and `/presente/[id]`: swap `src/lib/gifts.ts` mock for Supabase reads (server components).
- `/presente/[id]/pix`: becomes dynamic — real QR from the created charge + status polling.
- `/noivos/login`: wires to `/api/admin/login`.
- `/noivos`, `/noivos/novo`: real data + gift CRUD; add edit/delete affordances to the dashboard rows (small UI addition not in the original design).

## Environment

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
ABACATEPAY_API_KEY
ABACATEPAY_WEBHOOK_SECRET
ADMIN_PASSWORD
SESSION_SECRET
```

## Error handling

- Route handlers validate bodies (zod or manual checks) and return 400/401/404/409 with a message the UI can show.
- Webhook is idempotent: marking an already-`paid` contribution `paid` is a no-op.
- AbacatePay API failure on contribution creation → 502 with a retry message; no orphan rows (insert only after charge creation succeeds).

## Testing

- Unit: BR/webhook handler logic (signature check, idempotency) and the raised-sum query.
- Manual E2E: AbacatePay dev mode (`devMode: true` charges) for the full contribute→webhook→paid loop; double-reservation returns 409.

## Out of scope

Multi-wedding support, e-mail notifications, refunds, editing/canceling contributions, Supabase Auth, static-QR fallback mode.

## Success criteria

A guest can contribute and see the vaquinha total update after paying (webhook-driven, no manual step); a guest can reserve an item exactly once; the couple can log in, manage gifts, and see paid totals — all with real persisted data.
