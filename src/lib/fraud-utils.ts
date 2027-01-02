/**
 * Given a set of timestamps (e.g. redemption requests by one user), returns
 * the largest number of them that fall within any sliding window of
 * `windowMs` milliseconds. Used to flag "3 redemptions within 24h" style
 * signals without needing a DB window-function query.
 */
export function maxEventsInWindow(timestamps: Date[], windowMs: number): number {
  if (timestamps.length === 0) return 0;
  const sorted = [...timestamps].sort((a, b) => a.getTime() - b.getTime());
  let max = 1;
  for (let i = 0; i < sorted.length; i++) {
    let count = 1;
    for (let j = i + 1; j < sorted.length; j++) {
      if (sorted[j].getTime() - sorted[i].getTime() <= windowMs) count++;
      else break;
    }
    if (count > max) max = count;
  }
  return max;
}
