/**
 * Tower of Hell Skill Leaderboard (ToHSLB) Rating Formula (/10)
 *
 * Original spreadsheet formula (with Consistency /5 and Transitioning /5):
 *   MIN(10, 0.4 + 0.48 * Speed + 3.36 / (1 + EXP(-2.5 * (Cons5 - 2.35))) + 1.44 / (1 + EXP(-2.5 * (Trans5 - 2.35))))
 *
 * Adapted for Consistency and Transitioning on a /10 scale (val5 = val10 / 2):
 *   -2.5 * (val10 / 2 - 2.35) = -1.25 * (val10 - 4.7)
 */
export function calculateRating(
  speed: number | null,
  consistency: number | null,
  transitioning: number | null
): number | null {
  if (speed === null || consistency === null || transitioning === null) {
    return null;
  }

  const raw =
    0.4 +
    0.48 * speed +
    3.36 / (1 + Math.exp(-1.25 * (consistency - 4.7))) +
    1.44 / (1 + Math.exp(-1.25 * (transitioning - 4.7)));

  const clamped = Math.min(10, Math.max(0, raw));
  return Math.round(clamped * 100) / 100;
}
