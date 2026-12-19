# DevArena

A coding assessment arena. A candidate opens a challenge, writes a solution in the browser, and the
judge runs every test case in a dedicated worker with a hard time limit, then scores it, times it and
records the submission.

Live: https://ehabmahmoudramadan-crypto.github.io/devarena/

---

## The security note, answered first

The brief said code execution must run inside an isolated sandbox, never on the main server. This
build has no server at all, and the isolation it does have is stated precisely rather than implied:

**What the judge actually does.** Each test case is executed in a fresh dedicated `Worker`
(`src/worker/sandbox.worker.ts`). Before the candidate's code is evaluated, the worker deletes every
network and storage primitive reachable from its scope: `fetch`, `XMLHttpRequest`, `WebSocket`,
`EventSource`, `importScripts`, `indexedDB`, `caches`, `BroadcastChannel`, `Notification`, `Worker`
and `SharedWorker`. The code is compiled with `new Function` under `"use strict"`, with `window`,
`document`, `self` and `globalThis` shadowed to `undefined`. When the time limit expires the main
thread calls `worker.terminate()`. That is a real kill of a real thread, not a cooperative stop that
a loop can ignore.

**What that isolation is worth.** It stops the candidate's code from reaching the network, the page,
the DOM, or local storage, and it guarantees that a hanging solution cannot freeze the assessment. It
does **not** protect the machine from a hostile program the way a container or a VM does: a worker
shares the browser process, so this is suitable for assessing honest candidates and unsuitable for
running code from people actively trying to break out. That is the honest boundary, and the README
would be lying if it called this a container.

**What a production runner needs.** A container per submission with no network, a read-only root
filesystem, a CPU and memory cap, a wall-clock kill from outside the container, seccomp and
user-namespace isolation, and an artifact store the code cannot write to. FastAPI would queue the
job, PostgreSQL would hold the submission and the verdict, and the worker would run behind a queue
with its own network namespace. None of that is running here.

## What is real, and what is not

**Real, in this tab:**

- The code editor. A real textarea with line numbers, tab handling and `Cmd/Ctrl+Enter` to run.
- The judge. Each case runs the candidate's function with real arguments and compares the returned
  value to the expected value as JSON. Failures show the exact value that came back.
- Time limits. A solution that loops forever is terminated per case, and the case is marked
  `terminated`, not failed silently.
- Scoring. Weighted per case (hidden cases weigh more), plus a difficulty multiplier. The score is
  arithmetic on the results, not a stored number.
- Submissions, the scoreboard and the analytics are computed from what you actually ran in this
  browser.
- Reliability measurement. Run the same solution five times and see whether the verdict and the
  judge time are stable.

**Not real, and labelled in the UI:**

- Python. The language selector lists it, and choosing it shows a notice: the judge is a JavaScript
  worker, and shipping a Python runtime would mean bundling a WebAssembly interpreter. It is not
  pretended otherwise. The test-case format is language-neutral, so a Python runner would attach
  where `runOneCase` is called.
- The leaderboard. It starts empty. The admin view can insert a clearly labelled sample cohort for
  demonstration; those rows are prefixed `sample:` and are never counted as real candidates.
- No server, no database, no accounts. Submissions live in `localStorage`; the admin view exports
  them as JSON.

## Research component

**Code evaluation metrics.** Each case carries a weight, hidden cases weigh more, and difficulty
multiplies the total (`src/lib/scoring.ts`). The judge reports passed, failed and terminated
separately, because a timeout is a different signal from a wrong answer: one says the candidate's
solution does not terminate, the other says it terminates with the wrong value.

**Execution isolation.** Described above, including what a worker does not protect against. The
isolation is a thread boundary plus deletion of host primitives plus an external kill.

**Performance benchmarking.** The analytics view reports median judge time per challenge from real
runs. The reliability panel runs one case five times and shows the spread, because a verdict that
changes between runs is worse than a slow one.

**Automated assessment reliability.** Two things are measured rather than assumed: verdict stability
(the same code five times) and the per-case time distribution. Judge time varies; the verdict does
not, because the limit is enforced by termination rather than by a race against a timer.

## Design

Deliberately a different world from the API workbench in this portfolio: ink-blue night, one electric
lime, scoreboard numerals set in Bricolage Grotesque, monospace only for code and data. The judge
output is the loudest thing on the screen because it is the answer.

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build
npm run preview
```

Deploy is `.github/workflows/pages.yml`: type-check, build, publish `dist/` on every push to `main`.

## Layout

```
src/
  worker/sandbox.worker.ts   the judge, with host primitives removed before evaluation
  lib/sandbox.ts             one worker per case, hard timeout, termination, scoring
  lib/scoring.ts             difficulty weights, leaderboard, per-track statistics
  lib/challenges.ts          four challenges and their real test cases
  lib/storage.ts             local persistence and file export
  components/                (App.tsx holds the arena, scoreboard, analytics and admin views)
```

Built by Ehab Mahmoud.
