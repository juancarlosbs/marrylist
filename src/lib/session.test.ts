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
