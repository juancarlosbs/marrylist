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
  it("parses an amount with a thousands separator and comma decimal", () => {
    expect(parseAmountToCents("1.500,00")).toBe(150000);
  });
  it("parses a large amount with a thousands separator", () => {
    expect(parseAmountToCents("8.000,00")).toBe(800000);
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
