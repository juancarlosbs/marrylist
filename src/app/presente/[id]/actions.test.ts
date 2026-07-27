import { beforeEach, describe, expect, it, vi } from "vitest";

const inserts: Record<string, unknown>[] = [];
let insertError: { code: string } | null = null;
let existingReservation: { client_token: string } | null = null;

vi.mock("@/lib/supabase", () => ({
  supabaseAdmin: () => ({
    from: () => ({
      insert: async (row: Record<string, unknown>) => {
        inserts.push(row);
        return { error: insertError };
      },
      select: () => ({
        eq: () => ({
          single: async () => ({ data: existingReservation }),
        }),
      }),
    }),
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { confirmContribution, reserveGift } from "./actions";

function form(overrides: Record<string, string> = {}) {
  const fd = new FormData();
  fd.set("giftId", "gift-1");
  fd.set("amountCents", "5000");
  fd.set("guestName", "Ana");
  fd.set("message", "");
  fd.set("token", "11111111-1111-1111-1111-111111111111");
  for (const [key, value] of Object.entries(overrides)) fd.set(key, value);
  return fd;
}

describe("confirmContribution", () => {
  beforeEach(() => {
    inserts.length = 0;
    insertError = null;
  });

  it("sends the idempotency token with the insert", async () => {
    await expect(confirmContribution(form())).rejects.toThrow(
      "REDIRECT:/obrigado"
    );
    expect(inserts[0]).toMatchObject({
      client_token: "11111111-1111-1111-1111-111111111111",
    });
  });

  it("treats a duplicate token as success (double submit)", async () => {
    insertError = { code: "23505" };
    await expect(confirmContribution(form())).rejects.toThrow(
      "REDIRECT:/obrigado"
    );
  });

  it("rejects a missing token", async () => {
    await expect(confirmContribution(form({ token: "" }))).rejects.toThrow(
      "Invalid contribution"
    );
  });
});

function reserveForm(token: string) {
  const fd = new FormData();
  fd.set("giftId", "gift-1");
  fd.set("guestName", "Ana");
  fd.set("message", "");
  fd.set("token", token);
  return fd;
}

describe("reserveGift", () => {
  beforeEach(() => {
    inserts.length = 0;
    insertError = null;
    existingReservation = null;
  });

  it("sends the idempotency token with the insert", async () => {
    await expect(reserveGift(null, reserveForm("token-a"))).rejects.toThrow(
      "REDIRECT:/obrigado"
    );
    expect(inserts[0]).toMatchObject({ client_token: "token-a" });
  });

  it("treats a repeated submission from the same guest as success", async () => {
    insertError = { code: "23505" };
    existingReservation = { client_token: "token-a" };
    await expect(reserveGift(null, reserveForm("token-a"))).rejects.toThrow(
      "REDIRECT:/obrigado"
    );
  });

  it("returns an error when another guest already reserved the gift", async () => {
    insertError = { code: "23505" };
    existingReservation = { client_token: "token-b" };
    const result = await reserveGift(null, reserveForm("token-a"));
    expect(result).toEqual({
      error: "Esse presente acabou de ser reservado por outra pessoa.",
    });
  });
});
