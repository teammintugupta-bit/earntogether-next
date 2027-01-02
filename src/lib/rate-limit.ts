export const LOGIN_LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const LOGIN_LOCKOUT_MAX_FAILURES = 5;

/**
 * Given timestamps of recent FAILED login attempts for one identifier
 * (already pre-filtered to within the lockout window), decides whether
 * further attempts should be blocked.
 */
export function shouldLockOut(recentFailureTimestamps: Date[], maxFailures: number = LOGIN_LOCKOUT_MAX_FAILURES): boolean {
  return recentFailureTimestamps.length >= maxFailures;
}
