# Marrylist — Wedding Gift List UI Design (Pencil)

Date: 2026-07-13
Status: approved scope, pending spec review
Deliverable: a `.pen` design file (Pencil MCP) with 6 mobile frames. No application code in this phase.

## Context

Single-wedding gift list app (Next.js 16, nothing implemented yet). Two sides: public guest page and couple's admin panel. Mixed gift model:

- **Money gifts are crowdfunding pools ("vaquinhas")**: an expensive item (e.g. honeymoon, R$ 5.000) has a goal; guests contribute partial amounts. Cards show progress (e.g. "R$ 1.850 de R$ 5.000") with a progress bar.
- **Physical gifts**: guest reserves the item ("vou dar esse") and buys it offline; app tracks who reserved what.

## Visual identity

- Mobile-first, frames at 390×844.
- Palette: cream/off-white background, rosé accent (~#B76E79), sage green secondary, soft dark-brown text.
- Typography: elegant serif (Playfair Display style) for couple names/titles, light sans (Inter style) for body.
- Rounded cards, generous whitespace, wedding-invitation feel.

## Frames

1. **Public page (guest)**
   - Hero: couple monogram/names, wedding date, short welcome line.
   - Filter chips: Todos · Vaquinhas · Itens.
   - 2-column card grid: photo, gift name; money cards show progress bar + "R$ X de R$ Y"; physical cards show price/label + state (disponível / reservado).

2. **Contribute to vaquinha (money gift detail)**
   - Photo, name, description, progress bar with amount raised vs. goal.
   - Quick amount chips + free amount input, guest name, optional message.
   - CTA leading to PIX QR code.

3. **Reserve physical gift (detail)**
   - Photo, name, description.
   - "Reservar este presente" with guest name + optional message.

4. **Confirmation**
   - Thank-you screen with couple names and a warm message.

5. **Couple login**
   - Minimal: monogram + single password field.

6. **Couple dashboard**
   - Top stats: total raised, gifts reserved count.
   - Gift list with per-item status (progress for vaquinhas, reserved-by for physical) and contributor names.
   - "+ adicionar presente" form: photo, name, type (vaquinha/físico), goal or price.

## Out of scope

RSVP, guest message wall, couple profile editing, payments integration, any code.

## Success criteria

All 6 frames exist in one `.pen` file, consistent with the visual identity, validated with Pencil screenshots and no layout errors in `snapshot_layout`.
