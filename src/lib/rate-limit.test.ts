import { describe, expect, it } from "vitest";
import { isRateLimited, recordFailedAttempt } from "./rate-limit";

describe("rate-limit", () => {
  it("allows attempts under the limit, then blocks", () => {
    const key = "1.2.3.4";
    for (let i = 0; i < 5; i++) {
      expect(isRateLimited(key)).toBe(false);
      recordFailedAttempt(key);
    }
    expect(isRateLimited(key)).toBe(true);
  });

  it("tracks keys independently", () => {
    expect(isRateLimited("5.6.7.8")).toBe(false);
  });
});
