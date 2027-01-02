export const REDEEM_OPTIONS: Record<number, number> = {
  500: 50,
  1000: 100,
  2500: 260,
};

export function inrForPoints(points: number): number | undefined {
  return REDEEM_OPTIONS[points];
}
