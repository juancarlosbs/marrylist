import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "ml_session";

export function sessionToken(secret: string): string {
  return createHmac("sha256", secret).update("admin").digest("hex");
}

export function isValidSession(
  token: string | undefined,
  secret: string
): boolean {
  if (!token) return false;
  const expected = Buffer.from(sessionToken(secret));
  const actual = Buffer.from(token);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
