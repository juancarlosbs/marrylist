# Marrylist — Admin Gift Detail & Edit Screens Design

Date: 2026-07-23
Status: approved scope (Pencil mockups reviewed and iterated with user), pending spec review
Deliverable: implementation plan + code for two new admin (noivos) routes. Pencil mockups already exist in `pencil-new.pen` (frames `Admin - Gift Detail`, `Admin - Gift Detail (Item)`, `Admin - Edit Gift`, `Admin - Edit Gift (Item)`).

## Context

On the noivos (couple) dashboard (`/noivos`), each created gift row currently links to the **public** guest-facing page (`/presente/[id]`). There is no admin view of a gift's details or its donors, and no way to edit a gift after creation (only create, via `/noivos/novo`, and delete, inline on the dashboard).

This feature adds:
1. An admin gift detail screen, reachable by tapping a gift in the dashboard list.
2. An edit screen for that gift's fields, reachable from an edit icon on the detail screen.

## Data model (existing, Supabase)

- `gifts`: name, description, image_url, type (`vaquinha` | `item`), goal_cents, price_cents, store_url.
- `contributions` (vaquinha donors): gift_id, guest_name, message, amount_cents, created_at. Many per gift.
- `reservations` (item donor): gift_id (unique), guest_name, message, created_at. At most one per gift.

`src/lib/data.ts` currently selects `contributions(amount_cents)` and `reservations(guest_name)` only — sufficient for the dashboard list, not for a donor list. It needs `guest_name`, `message`, `created_at` on contributions, and `message`, `created_at` on reservations.

## Routes

- `/noivos/presente/[id]` — admin gift detail (new).
- `/noivos/presente/[id]/editar` — edit form (new).
- Dashboard list link changes from `/presente/${g.id}` to `/noivos/presente/${g.id}`.

## Screen 1: Admin Gift Detail

Matches existing `BackNav`-style full-page convention (no modal/dialog primitive exists in the app). Layout, top to bottom:

1. Nav: back arrow (→ `/noivos`) + title "Presente" + edit icon (pencil, → `/noivos/presente/[id]/editar`), title and edit icon on opposite ends of the row.
2. Photo (falls back to a neutral placeholder if `image_url` is null).
3. Gift name (heading), description.
4. Type-specific block:
   - `vaquinha`: existing `ProgressBar` + "R$ X arrecadados" / "meta R$ Y" line.
   - `item`: price + status pill ("Reservado" in accent tones / "Disponível" in sage tones), same tokens as the dashboard list's implicit state.
5. "Doadores" section: header with title + count, then one row per donor:
   - `vaquinha`: one row per `contributions` record — avatar (first-letter initial), name, message, date, contributed amount.
   - `item`: zero or one row from `reservations` — avatar, name, message, date, **no amount** (reservations don't carry an amount).
   - Empty state (no donors yet): a short muted line, e.g. "Ainda não há doadores." — not built in Pencil, small enough to add directly in code.

No delete-donor affordance — considered during design and explicitly dropped by the user.

## Screen 2: Edit Gift

Reuses the exact field set and component patterns from `/noivos/novo` (`Field`, type toggle, photo upload, textarea), pre-filled with the gift's current values:

- Photo: shows the current `image_url` as the upload area's background with a "Trocar foto" overlay label (falls back to the existing empty "Adicionar foto" prompt state if there's no current photo). Selecting a new file replaces it; if no new file is chosen, the existing image is kept.
- Type toggle: shown but disabled/read-only, fixed to the gift's current `type`. Changing type post-creation would orphan existing `contributions`/`reservations` rows tied to the other type, so it's not allowed from this screen.
- Name field: current `name`.
- Amount field: current `goal` (vaquinha) or `price` (item), formatted as the same "R$ 0,00"-style input used on creation.
- Store link field (item only): current `storeUrl`.
- Description: current `description`.
- Submit: "Salvar alterações" → updates the row and redirects back to `/noivos/presente/[id]`.

## Server actions (`src/app/noivos/(private)/actions.ts`)

- Add `updateGift(formData)`: mirrors `createGift`'s validation/shape, but does an `.update()` `.eq("id", ...)` instead of `.insert()`, keyed by a hidden `giftId` field. Only replaces `image_url` if a new photo file was submitted. Same `assertAdmin()` guard, `revalidatePath("/")` + the two admin paths, then `redirect` to the detail page.
- No changes needed to `deleteGift` — it stays as-is on the dashboard.

## Data layer changes (`src/lib/data.ts`)

- Extend `Row`/`SELECT` to also fetch `guest_name`, `message`, `created_at` on both `contributions` and `reservations`.
- Add a `Donor` shape and a `fetchGiftDonors(gift: Gift, row)` mapping (or fold donors into `fetchGift`'s return value) — final shape decided in the implementation plan.

## Out of scope

- Delete-donor / delete-reservation flow (explicitly dropped mid-design).
- Changing gift `type` after creation (see edit screen's type toggle, above).
- Any modal/dialog UI primitive — everything is a full page, matching the rest of the app.

## Success criteria

- Tapping a gift on `/noivos` opens `/noivos/presente/[id]` showing the correct type-specific block and the real donor list for that gift.
- Tapping the edit icon opens `/noivos/presente/[id]/editar` pre-filled with the gift's current data; submitting updates the row in Supabase and redirects back to the detail page reflecting the change.
- Existing dashboard, create, and delete flows are unaffected.
