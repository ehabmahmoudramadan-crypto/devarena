import type { Challenge } from './types';

/**
 * Four challenges with real test cases. The expected values are computed by
 * hand here, and the judge compares the candidate's return value to them as
 * JSON, so nothing about a pass is estimated.
 */
export const CHALLENGES: Challenge[] = [
  {
    id: 'ch-normalise',
    title: 'Normalise a phone list',
    track: 'strings',
    difficulty: 'warmup',
    prompt:
      'Each entry is a phone number written the way a person typed it. Return the same numbers in the same order, reduced to digits only, with a leading 00 replaced by nothing. Entries with fewer than eight digits are dropped.',
    signature: 'normalise(phones: string[]): string[]',
    functionName: 'normalise',
    timeLimitMs: 2000,
    starter: `function normalise(phones) {
  // your code here
  return [];
}
`,
    cases: [
      {
        id: 'c1',
        name: 'spaces and dashes',
        args: [['+20 100 123 4567', '(20) 100-123-4568']],
        expected: ['201001234567', '201001234568'],
        hidden: false,
        weight: 1,
      },
      {
        id: 'c2',
        name: 'international prefix',
        args: [['0044 7700 900123', '0049 30 123456']],
        expected: ['447700900123', '4930123456'],
        hidden: false,
        weight: 1,
      },
      {
        id: 'c3',
        name: 'short entries dropped',
        args: [['12345', '+20 100 000 0000', '']],
        expected: ['201000000000'],
        hidden: false,
        weight: 1,
      },
      {
        id: 'c4',
        name: 'dots and slashes',
        args: [['20.100.123.4567', '20/100/123/4567']],
        expected: ['201001234567', '201001234567'],
        hidden: true,
        weight: 2,
      },
      {
        id: 'c5',
        name: 'empty input',
        args: [[]],
        expected: [],
        hidden: true,
        weight: 1,
      },
    ],
  },
  {
    id: 'ch-two-sum',
    title: 'Two numbers, one target',
    track: 'algorithms',
    difficulty: 'core',
    prompt:
      'Given a list of integers and a target, return the indices of the two numbers that add up to the target, lower index first. Every input has exactly one answer, and the same element cannot be used twice.',
    signature: 'twoSum(nums: number[], target: number): number[]',
    functionName: 'twoSum',
    timeLimitMs: 2000,
    starter: `function twoSum(nums, target) {
  // your code here
  return [];
}
`,
    cases: [
      {
        id: 't1',
        name: 'small list',
        args: [[2, 7, 11, 15], 9],
        expected: [0, 1],
        hidden: false,
        weight: 1,
      },
      {
        id: 't2',
        name: 'answer at the end',
        args: [[3, 2, 4], 6],
        expected: [1, 2],
        hidden: false,
        weight: 1,
      },
      {
        id: 't3',
        name: 'negatives',
        args: [[-3, 4, 3, 90], 0],
        expected: [0, 2],
        hidden: false,
        weight: 1,
      },
      {
        id: 't4',
        name: 'same value twice',
        args: [[1, 1, 5, 9], 2],
        expected: [0, 1],
        hidden: true,
        weight: 2,
      },
      {
        id: 't5',
        name: 'two thousand entries',
        args: [Array.from({ length: 2000 }, (_, i) => i * 3), 5994],
        expected: [1997, 1998],
        hidden: true,
        weight: 2,
      },
    ],
  },
  {
    id: 'ch-merge',
    title: 'Merge overlapping intervals',
    track: 'data',
    difficulty: 'core',
    prompt:
      'Each interval is [start, end]. Merge every pair that overlaps or touches, and return the merged intervals sorted by start. Touching counts: [1,4] and [4,6] become [1,6].',
    signature: 'mergeIntervals(intervals: number[][]): number[][]',
    functionName: 'mergeIntervals',
    timeLimitMs: 2500,
    starter: `function mergeIntervals(intervals) {
  // your code here
  return [];
}
`,
    cases: [
      {
        id: 'm1',
        name: 'one overlap',
        args: [[[1, 3], [2, 6], [8, 10]]],
        expected: [[1, 6], [8, 10]],
        hidden: false,
        weight: 1,
      },
      {
        id: 'm2',
        name: 'touching intervals',
        args: [[[1, 4], [4, 6]]],
        expected: [[1, 6]],
        hidden: false,
        weight: 1,
      },
      {
        id: 'm3',
        name: 'unsorted input',
        args: [[[5, 7], [1, 2], [2, 4]]],
        expected: [[1, 4], [5, 7]],
        hidden: false,
        weight: 1,
      },
      {
        id: 'm4',
        name: 'nested intervals',
        args: [[[1, 10], [2, 3], [4, 5]]],
        expected: [[1, 10]],
        hidden: true,
        weight: 2,
      },
      {
        id: 'm5',
        name: 'nothing to merge',
        args: [[]],
        expected: [],
        hidden: true,
        weight: 1,
      },
    ],
  },
  {
    id: 'ch-window',
    title: 'Rolling window maximum',
    track: 'algorithms',
    difficulty: 'hard',
    prompt:
      'Return the maximum of every window of size k as the window slides from left to right. If k is larger than the list, return an empty array.',
    signature: 'windowMax(nums: number[], k: number): number[]',
    functionName: 'windowMax',
    timeLimitMs: 2500,
    starter: `function windowMax(nums, k) {
  // your code here
  return [];
}
`,
    cases: [
      {
        id: 'w1',
        name: 'three wide',
        args: [[1, 3, -1, -3, 5, 3, 6, 7], 3],
        expected: [3, 3, 5, 5, 6, 7],
        hidden: false,
        weight: 1,
      },
      {
        id: 'w2',
        name: 'window of one',
        args: [[4, 2, 9], 1],
        expected: [4, 2, 9],
        hidden: false,
        weight: 1,
      },
      {
        id: 'w3',
        name: 'k larger than the list',
        args: [[1, 2], 5],
        expected: [],
        hidden: false,
        weight: 1,
      },
      {
        id: 'w4',
        name: 'descending list',
        args: [[9, 8, 7, 6, 5], 2],
        expected: [9, 8, 7, 6],
        hidden: true,
        weight: 2,
      },
      {
        id: 'w5',
        name: 'ten thousand entries',
        args: [Array.from({ length: 10000 }, (_, i) => (i * 7919) % 1000), 50],
        expected: buildWindowExpected(Array.from({ length: 10000 }, (_, i) => (i * 7919) % 1000), 50),
        hidden: true,
        weight: 3,
      },
    ],
  },
];

/** The expected output for the large case is computed, not typed, so the test
 *  stays correct if the generator above changes. */
function buildWindowExpected(nums: number[], k: number): number[] {
  const out: number[] = [];
  for (let index = 0; index + k <= nums.length; index += 1) {
    out.push(Math.max(...nums.slice(index, index + k)));
  }
  return out;
}

export const CANDIDATES = [
  { id: 'you', name: 'You', role: 'Candidate session', invited: new Date().toISOString(), status: 'in progress' as const },
];
