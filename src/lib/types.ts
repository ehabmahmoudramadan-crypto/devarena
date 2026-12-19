export type Language = 'javascript' | 'python';

export interface TestCase {
  id: string;
  name: string;
  args: unknown[];
  expected: unknown;
  hidden: boolean;
  weight: number;
}

export interface Challenge {
  id: string;
  title: string;
  track: 'algorithms' | 'data' | 'strings';
  difficulty: 'warmup' | 'core' | 'hard';
  prompt: string;
  signature: string;
  functionName: string;
  starter: string;
  cases: TestCase[];
  timeLimitMs: number;
}

export interface CaseResult {
  caseId: string;
  passed: boolean;
  actual: string;
  expected: string;
  error?: string;
  ms: number;
  timedOut: boolean;
}

export interface RunResult {
  challengeId: string;
  language: Language;
  startedAt: string;
  totalMs: number;
  cases: CaseResult[];
  score: number;
  maxScore: number;
  passed: number;
  failed: number;
  timedOut: number;
  compileError?: string;
}

export interface Submission {
  id: string;
  challengeId: string;
  challengeTitle: string;
  language: Language;
  code: string;
  score: number;
  maxScore: number;
  passed: number;
  total: number;
  totalMs: number;
  at: string;
  candidate: string;
}

export interface Candidate {
  id: string;
  name: string;
  role: string;
  invited: string;
  status: 'invited' | 'in progress' | 'submitted';
  score: number;
  solved: number;
  attempts: number;
}

export interface ReliabilityRun {
  caseId: string;
  times: number[];
  passed: boolean[];
}
