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

  it("strips accents from name and city", () => {
    const p = pixPayload({
      key: "a@b.com",
      name: "João e Conceição",
      city: "São Paulo",
      amountCents: 100,
    });
    expect(p).toContain("Joao e Conceicao");
    expect(p).toContain("Sao Paulo");
    expect(p.slice(-4)).toBe(crc16(p.slice(0, -4)));
  });
});
