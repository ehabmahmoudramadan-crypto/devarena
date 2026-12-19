import SandboxWorker from '../worker/sandbox.worker?worker';
import type { CaseResult, Challenge, RunResult } from './types';

export interface CaseSpec {
  id: string;
  args: unknown[];
}

interface OneShot {
  ok: boolean;
  value?: string;
  error?: string;
  ms: number;
  timedOut: boolean;
}

/**
 * One case, one worker, one time limit. A new worker per case means a solution
 * that hangs cannot poison the next case: the worker is terminated, not asked
 * to stop.
 */
export function runOneCase(
  code: string,
  functionName: string,
  args: unknown[],
  timeoutMs: number,
): Promise<OneShot> {
  return new Promise((resolve) => {
    const started = performance.now();
    let settled = false;
    let worker: Worker;
    try {
      worker = new SandboxWorker();
    } catch (error) {
      resolve({
        ok: false,
        error: error instanceof Error ? error.message : 'The sandbox worker could not start.',
        ms: Math.round(performance.now() - started),
        timedOut: false,
      });
      return;
    }

    const finish = (payload: Omit<OneShot, 'ms'>) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      worker.terminate();
      resolve({ ...payload, ms: Math.round(performance.now() - started) });
    };

    const timer = window.setTimeout(() => {
      finish({ ok: false, error: `Terminated after ${timeoutMs}ms`, timedOut: true });
    }, timeoutMs);

    worker.addEventListener('message', (event: MessageEvent) => {
      const data = event.data as { ok: boolean; value?: string; error?: string };
      finish({ ok: data.ok, value: data.value, error: data.error, timedOut: false });
    });
    worker.addEventListener('error', (event: ErrorEvent) => {
      finish({ ok: false, error: event.message || 'The worker crashed.', timedOut: false });
    });

    worker.postMessage({ code, functionName, args, id: 'case' });
  });
}

export function sameValue(actual: string | undefined, expected: unknown): boolean {
  if (actual === undefined) return false;
  let parsed: unknown;
  try {
    parsed = JSON.parse(actual);
  } catch {
    return false;
  }
  return JSON.stringify(parsed) === JSON.stringify(expected === undefined ? null : expected);
}

function describe(value: unknown): string {
  const text = JSON.stringify(value);
  if (text === undefined) return 'undefined';
  return text.length > 160 ? `${text.slice(0, 160)}...` : text;
}

/**
 * Runs every case and scores them. A case that throws, times out or returns the
 * wrong value is a failure; nothing is rounded up.
 */
export async function runChallenge(
  code: string,
  challenge: Challenge,
  options: { onlyVisible?: boolean; repeat?: number } = {},
): Promise<RunResult> {
  const startedAt = new Date();
  const t0 = performance.now();
  const cases = options.onlyVisible ? challenge.cases.filter((c) => !c.hidden) : challenge.cases;
  const results: CaseResult[] = [];

  for (const testCase of cases) {
    const attempts = Math.max(1, Math.min(5, options.repeat ?? 1));
    let last: OneShot | null = null;
    let passes = 0;
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      last = await runOneCase(code, challenge.functionName, testCase.args, challenge.timeLimitMs);
      if (last.ok && sameValue(last.value, testCase.expected)) passes += 1;
    }
    const shot = last as OneShot;
    const passed = passes === attempts;
    results.push({
      caseId: testCase.id,
      passed,
      actual: shot.timedOut ? 'terminated' : shot.ok ? shot.value ?? 'undefined' : shot.error ?? 'error',
      expected: describe(testCase.expected),
      error: shot.ok ? undefined : shot.error,
      ms: shot.ms,
      timedOut: shot.timedOut,
    });
  }

  const maxScore = cases.reduce((sum, c) => sum + c.weight, 0);
  const score = results.reduce((sum, result, index) => {
    return sum + (result.passed ? cases[index].weight : 0);
  }, 0);

  return {
    challengeId: challenge.id,
    language: 'javascript',
    startedAt: startedAt.toISOString(),
    totalMs: Math.round(performance.now() - t0),
    cases: results,
    score,
    maxScore,
    passed: results.filter((r) => r.passed).length,
    failed: results.filter((r) => !r.passed && !r.timedOut).length,
    timedOut: results.filter((r) => r.timedOut).length,
  };
}

/** Repeats one case to see whether the verdict is stable. */
export async function measureReliability(code: string, challenge: Challenge, caseId: string, repeats = 5) {
  const testCase = challenge.cases.find((c) => c.id === caseId) ?? challenge.cases[0];
  const times: number[] = [];
  const passed: boolean[] = [];
  for (let index = 0; index < repeats; index += 1) {
    const shot = await runOneCase(code, challenge.functionName, testCase.args, challenge.timeLimitMs);
    times.push(shot.ms);
    passed.push(shot.ok && sameValue(shot.value, testCase.expected));
  }
  return { caseId: testCase.id, times, passed };
}
