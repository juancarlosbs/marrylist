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
