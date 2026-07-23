const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

// ponytail: in-memory, per-process — resets on redeploy/restart and doesn't
// share state across instances. Swap for Redis/Upstash if this ever runs
// behind multiple server instances.
const attempts = new Map<string, { count: number; resetAt: number }>();

export function isRateLimited(key: string): boolean {
  const entry = attempts.get(key);
  if (!entry || Date.now() > entry.resetAt) return false;
  return entry.count >= MAX_ATTEMPTS;
}

export function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count++;
  }
}
