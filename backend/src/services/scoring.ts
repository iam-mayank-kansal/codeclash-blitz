/**
 * ClashScore Algorithm
 * ─────────────────────────────────────────────────────────────────────────────
 * Score = Correctness(50) + Efficiency(20) + Speed(20) + Penalty(-10 per err)
 * Max raw = 90 (no penalties)
 *
 * Elo is then updated using a K-factor system based on rank difference.
 */

export interface ScoringInput {
  testsPassed:       number;
  totalTests:        number;
  submissionTimeMs:  number;  // wall-clock time from match start
  matchDurationMs:   number;  // full allowed duration
  failedSubmissions: number;  // compile errors / wrong answers
  timeComplexity:    ComplexityClass;
  spaceComplexity:   ComplexityClass;
}

export type ComplexityClass =
  | 'O(1)'
  | 'O(log n)'
  | 'O(n)'
  | 'O(n log n)'
  | 'O(n^2)'
  | 'O(n^3)'
  | 'O(2^n)'
  | 'unknown';

const COMPLEXITY_SCORE: Record<ComplexityClass, number> = {
  'O(1)':      10,
  'O(log n)':  10,
  'O(n)':       9,
  'O(n log n)': 8,
  'O(n^2)':     5,
  'O(n^3)':     3,
  'O(2^n)':     1,
  'unknown':    5,
};

export interface ClashScoreBreakdown {
  correctness:  number;  // 0–50
  efficiency:   number;  // 0–20
  speed:        number;  // 0–20
  penalty:      number;  // negative: -10 per failed submit
  total:        number;  // sum, clamped 0–100
}

export function calculateClashScore(input: ScoringInput): ClashScoreBreakdown {
  const { testsPassed, totalTests, submissionTimeMs, matchDurationMs, failedSubmissions, timeComplexity, spaceComplexity } = input;

  // 1. Correctness: curved ratio for progression (0–60 pts)
  // Rewards getting ALL tests right significantly
  const ratio = totalTests > 0 ? testsPassed / totalTests : 0;
  const correctness = Math.pow(ratio, 0.8) * 60;  // Curved progression, not linear

  // 2. Efficiency: time + space complexity (0–25 pts)
  // Better reward for optimal solutions
  const timeScore  = COMPLEXITY_SCORE[timeComplexity] * 1.2;
  const spaceScore = COMPLEXITY_SCORE[spaceComplexity] * 1.2;
  const efficiency = Math.min(timeScore + spaceScore, 25);

  // 3. Speed: exponential decay (0–20 pts)
  // Reward solving quickly; impact scales with correctness
  const timeFraction = Math.min(submissionTimeMs / matchDurationMs, 1);
  const speedBase = Math.pow(1 - timeFraction, 1.5) * 20;
  const speed = Math.round(speedBase * (0.6 + ratio * 0.4));

  // 4. Penalty: -5 per attempt (max -25), less harsh than before
  const penalty = -Math.min(failedSubmissions * 5, 25);

  const rawTotal = correctness + efficiency + speed + penalty;
  const total = Math.max(0, Math.min(100, rawTotal));

  return {
    correctness: Math.round(correctness * 10) / 10,
    efficiency,
    speed,
    penalty,
    total: Math.round(total * 10) / 10,
  };
}

// ── Elo Rating ─────────────────────────────────────────────────────────────────
const K_FACTOR = 32;

export function updateElo(
  winnerElo: number,
  loserElo: number,
): { newWinnerElo: number; newLoserElo: number; eloGain: number } {
  const expectedWin  = 1 / (1 + Math.pow(10, (loserElo - winnerElo) / 400));
  const expectedLoss = 1 - expectedWin;

  const eloGain     = Math.round(K_FACTOR * (1 - expectedWin));
  const eloLoss     = Math.round(K_FACTOR * (0 - expectedLoss));

  return {
    newWinnerElo: winnerElo + eloGain,
    newLoserElo:  Math.max(100, loserElo + eloLoss),
    eloGain,
  };
}

export function getRankTier(elo: number): string {
  if (elo >= 2400) return 'MASTER';
  if (elo >= 2000) return 'DIAMOND';
  if (elo >= 1600) return 'PLATINUM';
  if (elo >= 1300) return 'GOLD';
  if (elo >= 1100) return 'SILVER';
  return 'BRONZE';
}
