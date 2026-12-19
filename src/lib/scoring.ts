import type { Challenge, Submission } from './types';

/** Points per challenge, weighted by difficulty. Kept in one place so the
 *  leaderboard and the admin view cannot disagree about the arithmetic. */
export const DIFFICULTY_WEIGHT: Record<Challenge['difficulty'], number> = {
  warmup: 1,
  core: 1.5,
  hard: 2,
};

export function challengePoints(challenge: Challenge): number {
  return Math.round(challenge.cases.reduce((sum, c) => sum + c.weight, 0) * DIFFICULTY_WEIGHT[challenge.difficulty]);
}

export function leaderboard(submissions: Submission[]): Submission[] {
  const best = new Map<string, Submission>();
  for (const submission of submissions) {
    const current = best.get(submission.candidate);
    if (!current) {
      best.set(submission.candidate, submission);
      continue;
    }
    if (
      submission.score > current.score ||
      (submission.score === current.score && submission.totalMs < current.totalMs)
    ) {
      best.set(submission.candidate, submission);
    }
  }
  return [...best.values()].sort((a, b) => b.score - a.score || a.totalMs - b.totalMs);
}

export interface TrackStats {
  challengeId: string;
  title: string;
  attempts: number;
  solved: number;
  passRate: number;
  medianMs: number;
  timeouts: number;
}

export function trackStats(submissions: Submission[]): TrackStats[] {
  const byChallenge = new Map<string, Submission[]>();
  for (const submission of submissions) {
    const list = byChallenge.get(submission.challengeId) ?? [];
    list.push(submission);
    byChallenge.set(submission.challengeId, list);
  }
  const out: TrackStats[] = [];
  for (const [challengeId, list] of byChallenge) {
    const solved = list.filter((s) => s.score === s.maxScore).length;
    const durations = list.map((s) => s.totalMs).sort((a, b) => a - b);
    out.push({
      challengeId,
      title: list[0].challengeTitle,
      attempts: list.length,
      solved,
      passRate: list.length ? Math.round((solved / list.length) * 100) : 0,
      medianMs: durations.length ? durations[Math.floor(durations.length / 2)] : 0,
      timeouts: list.filter((s) => s.score === 0).length,
    });
  }
  return out.sort((a, b) => b.attempts - a.attempts);
}
