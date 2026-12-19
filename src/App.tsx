import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CaseResult, Challenge, RunResult, Submission } from './lib/types';
import { CHALLENGES } from './lib/challenges';
import { measureReliability, runChallenge } from './lib/sandbox';
import { leaderboard, trackStats, challengePoints } from './lib/scoring';
import { download, loadState, saveState, uid } from './lib/storage';
import { useCountUp } from './lib/useCountUp';

type View = 'arena' | 'board' | 'admin' | 'analytics';

const VIEWS: Array<{ id: View; label: string }> = [
  { id: 'arena', label: 'Arena' },
  { id: 'board', label: 'Scoreboard' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'admin', label: 'Admin' },
];

const SAMPLE_COHORT: Submission[] = [
  {
    id: 'sample-1',
    challengeId: 'ch-two-sum',
    challengeTitle: 'Two numbers, one target',
    language: 'javascript',
    code: '',
    score: 7,
    maxScore: 7,
    passed: 5,
    total: 5,
    totalMs: 41,
    at: '2026-12-18T09:14:00.000Z',
    candidate: 'sample: Nour A.',
  },
  {
    id: 'sample-2',
    challengeId: 'ch-merge',
    challengeTitle: 'Merge overlapping intervals',
    language: 'javascript',
    code: '',
    score: 4,
    maxScore: 7,
    passed: 3,
    total: 5,
    totalMs: 63,
    at: '2026-12-18T09:31:00.000Z',
    candidate: 'sample: Karim S.',
  },
  {
    id: 'sample-3',
    challengeId: 'ch-window',
    challengeTitle: 'Rolling window maximum',
    language: 'javascript',
    code: '',
    score: 7,
    maxScore: 8,
    passed: 4,
    total: 5,
    totalMs: 128,
    at: '2026-12-18T10:02:00.000Z',
    candidate: 'sample: Mariam H.',
  },
];

export default function App() {
  const restored = useMemo(() => loadState(), []);
  const [view, setView] = useState<View>('arena');
  const [activeId, setActiveId] = useState(CHALLENGES[0].id);
  const [codeByChallenge, setCodeByChallenge] = useState<Record<string, string>>(restored?.code ?? {});
  const [submissions, setSubmissions] = useState<Submission[]>(restored?.submissions ?? []);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [language, setLanguage] = useState<'javascript' | 'python'>('javascript');
  const [sampleLoaded, setSampleLoaded] = useState(false);
  const [reliability, setReliability] = useState<{ times: number[]; passed: boolean[] } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [sideOpen, setSideOpen] = useState(false);

  const challenge = CHALLENGES.find((c) => c.id === activeId) ?? CHALLENGES[0];
  const code = codeByChallenge[challenge.id] ?? challenge.starter;

  useEffect(() => {
    const saved = saveState({ submissions, code: codeByChallenge, candidate: 'You' });
    setStorageError(saved.ok ? null : saved.error ?? 'storage refused the write');
  }, [submissions, codeByChallenge]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  const run = useCallback(async () => {
    if (language === 'python') {
      notify('Python is not executed in this build');
      return;
    }
    setRunning(true);
    setResult(null);
    try {
      const outcome = await runChallenge(code, challenge);
      setResult(outcome);
      notify(outcome.failed + outcome.timedOut === 0 ? 'Every case passed' : `${outcome.failed + outcome.timedOut} case(s) failed`);
    } finally {
      setRunning(false);
    }
  }, [code, challenge, language, notify]);

  const submit = useCallback(() => {
    if (!result) {
      notify('Run the cases before submitting');
      return;
    }
    const submission: Submission = {
      id: uid('sub'),
      challengeId: challenge.id,
      challengeTitle: challenge.title,
      language: 'javascript',
      code,
      score: result.score,
      maxScore: result.maxScore,
      passed: result.passed,
      total: result.cases.length,
      totalMs: result.totalMs,
      at: new Date().toISOString(),
      candidate: 'You',
    };
    setSubmissions((prev) => [submission, ...prev]);
    notify('Submission recorded');
    setView('board');
  }, [result, challenge, code, notify]);

  const checkReliability = useCallback(async () => {
    const measured = await measureReliability(code, challenge, challenge.cases[0].id, 5);
    setReliability({ times: measured.times, passed: measured.passed });
    setView('analytics');
  }, [code, challenge]);

  const shownScore = useCountUp(result?.score ?? 0);
  const board = leaderboard(sampleLoaded ? [...SAMPLE_COHORT, ...submissions] : submissions);
  const stats = trackStats(submissions);

  const solvedCount = useMemo(() => {
    const solved = new Set<string>();
    for (const submission of submissions) {
      if (submission.score === submission.maxScore) solved.add(submission.challengeId);
    }
    return solved;
  }, [submissions]);

  return (
    <div className="arena">
      <header className="bar">
        <div className="logo">
          <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
            <path d="M13 1.6 24 7.4v11.2L13 24.4 2 18.6V7.4z" fill="none" stroke="#2a3a56" strokeWidth="1.3" />
            <path d="M8.4 17.4 13 8l4.6 9.4z" fill="#c8f751" />
            <path d="M13 8v9.4" stroke="#080b14" strokeWidth="1.2" />
          </svg>
          <b>
            dev<span>arena</span>
          </b>
          <span className="tag">judged locally</span>
        </div>

        <button
          type="button"
          className="side-toggle"
          onClick={() => setSideOpen((open) => !open)}
          aria-expanded={sideOpen}
          aria-controls="challenge-list"
        >
          Challenges
        </button>

        <nav className="tabs" aria-label="Views">
          {VIEWS.map((item) => (
            <button key={item.id} type="button" aria-current={view === item.id} onClick={() => setView(item.id)}>
              {item.label}
            </button>
          ))}
        </nav>

        <div className="spacer" />

        <span className="pill">
          <span className="dot" /> sandbox: worker
        </span>
        <span className="pill">
          {solvedCount.size}/{CHALLENGES.length} solved
        </span>
      </header>

      <div className="body">
        <aside id="challenge-list" className={`side ${sideOpen ? 'open' : ''}`}>
          <div className="side-head">
            <h2>Challenge set</h2>
            <span className="eyebrow">{CHALLENGES.length} problems · javascript</span>
          </div>
          <div className="side-scroll">
            {CHALLENGES.map((item) => (
              <button
                key={item.id}
                type="button"
                className="challenge-item"
                aria-current={item.id === challenge.id}
                onClick={() => {
                  setActiveId(item.id);
                  setResult(null);
                  setReliability(null);
                  setView('arena');
                }}
              >
                <span className="top">
                  <span className={`badge ${item.difficulty}`}>{item.difficulty}</span>
                  {solvedCount.has(item.id) ? <span className="badge solved">solved</span> : null}
                </span>
                <span className="title">{item.title}</span>
                <span className="meta">
                  {item.cases.length} cases · {item.timeLimitMs}ms limit · {challengePoints(item)} pts
                </span>
              </button>
            ))}
          </div>
          <div className="side-head" style={{ borderTop: '1px solid var(--line)', borderBottom: 0 }}>
            <span className="eyebrow">Storage</span>
            <div className="mono" style={{ fontSize: 10.5, color: storageError ? 'var(--red)' : 'var(--mist)', marginTop: 4 }}>
              {storageError ? `not saved: ${storageError}` : 'submissions saved in this browser'}
            </div>
          </div>
        </aside>
        {sideOpen ? (
          <button type="button" className="side-scrim" aria-label="Close challenge list" onClick={() => setSideOpen(false)} />
        ) : null}

        <main className="main view-enter" key={view}>
          {view === 'arena' ? (
            <>
              <div className="problem">
                <span className="eyebrow">
                  {challenge.track} · {challenge.difficulty} · {challenge.cases.length} cases
                </span>
                <h1>{challenge.title}</h1>
                <p>{challenge.prompt}</p>
                <div className="sig">{challenge.signature}</div>
              </div>

              <div className="work">
                <section>
                  <div className="pane-bar">
                    <span className="eyebrow">Solution</span>
                    <div className="spacer" />
                    <select
                      className="btn btn-sm"
                      value={language}
                      onChange={(event) => setLanguage(event.target.value as 'javascript' | 'python')}
                      aria-label="Language"
                    >
                      <option value="javascript">JavaScript</option>
                      <option value="python">Python (not executed here)</option>
                    </select>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCodeByChallenge((prev) => ({ ...prev, [challenge.id]: challenge.starter }))}>
                      Reset
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => download(`${challenge.id}.js`, code)}>
                      Save file
                    </button>
                  </div>

                  <div className="editor-wrap">
                    <div className="gutter" aria-hidden="true">
                      {code.split('\n').map((_, index) => (
                        <div key={index}>{index + 1}</div>
                      ))}
                    </div>
                    <textarea
                      className="code-area"
                      value={code}
                      spellCheck={false}
                      onChange={(event) => setCodeByChallenge((prev) => ({ ...prev, [challenge.id]: event.target.value }))}
                      onKeyDown={(event) => {
                        if (event.key === 'Tab') {
                          event.preventDefault();
                          const target = event.currentTarget;
                          const start = target.selectionStart;
                          const next = `${code.slice(0, start)}  ${code.slice(target.selectionEnd)}`;
                          setCodeByChallenge((prev) => ({ ...prev, [challenge.id]: next }));
                          requestAnimationFrame(() => {
                            target.selectionStart = start + 2;
                            target.selectionEnd = start + 2;
                          });
                        }
                        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                          event.preventDefault();
                          void run();
                        }
                      }}
                      aria-label="Code editor"
                    />
                  </div>

                  <div className="pane-bar" style={{ borderTop: '1px solid var(--line)', borderBottom: 0 }}>
                    <button type="button" className="btn btn-run" onClick={() => void run()} disabled={running}>
                      {running ? 'Judging' : 'Run cases'}
                    </button>
                    <button type="button" className="btn" onClick={submit} disabled={!result}>
                      Submit
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => void checkReliability()}>
                      Check reliability
                    </button>
                    <div className="spacer" />
                    <span className="eyebrow">⌘↵ runs</span>
                  </div>

                  {language === 'python' ? (
                    <div className="notice">
                      <span>
                        <b>Python is not executed in this build.</b> The judge is a browser worker running JavaScript; a
                        Python runtime would mean shipping a WebAssembly interpreter, and pretending otherwise would be a
                        lie about what happened to your code. The README explains the isolation model and what a real
                        runner would need.
                      </span>
                    </div>
                  ) : null}
                </section>

                <section>
                  <div className="pane-bar">
                    <span className="eyebrow">Judge output</span>
                    <div className="spacer" />
                    {result ? (
                      <span className="mono" style={{ fontSize: 10.5, color: 'var(--dim)' }}>
                        {result.totalMs}ms total
                      </span>
                    ) : null}
                  </div>

                  {running ? (
                    <div className="empty running" style={{ position: 'relative', overflow: 'hidden' }}>
                      <div className="sweep" />
                      <h3>Running each case in its own worker</h3>
                      <p>Every case gets a fresh thread and a hard time limit. A hang is terminated, not asked to stop.</p>
                    </div>
                  ) : result ? (
                    <>
                      <div className={`score-hero ${result.failed + result.timedOut === 0 ? 'pass' : 'fail'}`}>
                        <div className="big">
                          {shownScore}
                          <span>/{result.maxScore}</span>
                        </div>
                        <div className="facts">
                          <div>
                            {result.passed} passed · {result.failed} failed · {result.timedOut} terminated
                          </div>
                          <div>judged in {result.totalMs}ms</div>
                          <div>{new Date(result.startedAt).toLocaleTimeString()}</div>
                        </div>
                      </div>
                      {result.cases.map((caseResult, index) => (
                        <CaseRow
                          key={caseResult.caseId}
                          result={caseResult}
                          name={challenge.cases[index]?.name ?? caseResult.caseId}
                          hidden={challenge.cases[index]?.hidden ?? false}
                        />
                      ))}
                    </>
                  ) : (
                    <div className="empty">
                      <h3>No verdict yet</h3>
                      <p>
                        Run the cases to see each one judged against its expected value, with the time it took and the
                        exact reason when it fails.
                      </p>
                    </div>
                  )}
                </section>
              </div>
            </>
          ) : null}

          {view === 'board' ? (
            <div className="page">
              <h1>Scoreboard</h1>
              <p className="lead">
                Ranked by best score per candidate, then by total judge time. Only submissions recorded in this browser
                appear here; the sample cohort is inserted on purpose from the admin view and is labelled as such.
              </p>
              <div className="stat-grid">
                <div className="stat-card">
                  <b>{board.length}</b>
                  <span>candidates on the board</span>
                </div>
                <div className="stat-card">
                  <b>{submissions.length}</b>
                  <span>submissions from this browser</span>
                </div>
                <div className="stat-card good">
                  <b>{solvedCount.size}</b>
                  <span>challenges you have solved</span>
                </div>
              </div>
              {board.length === 0 ? (
                <div className="empty" style={{ border: '1px solid var(--line)', borderRadius: 4 }}>
                  <h3>Nobody on the board yet</h3>
                  <p>Run a challenge, submit it, and your entry appears here. Nothing is invented to fill the table.</p>
                </div>
              ) : (
                <div className="board">
                  <div className="board-row head">
                    <span>#</span>
                    <span>Candidate</span>
                    <span style={{ textAlign: 'right' }}>Score</span>
                    <span style={{ textAlign: 'right' }}>Cases</span>
                    <span style={{ textAlign: 'right' }}>Time</span>
                  </div>
                  {board.map((entry, index) => (
                    <div key={entry.id} className={`board-row ${index === 0 ? 'first' : ''}`}>
                      <span className="rank">{index + 1}</span>
                      <span className="who">
                        {entry.candidate}
                        <small>{entry.challengeTitle}</small>
                      </span>
                      <span className="num">
                        {entry.score}/{entry.maxScore}
                      </span>
                      <span className="num">
                        {entry.passed}/{entry.total}
                      </span>
                      <span className="num">{entry.totalMs}ms</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}

          {view === 'analytics' ? (
            <div className="page">
              <h1>Assessment analytics</h1>
              <p className="lead">
                Every number here comes from submissions in this browser plus the current challenge bank. Pass rate is
                solved over attempted, judge time is the median of real runs, and the reliability panel measures whether
                the same code gets the same verdict twice.
              </p>

              <div className="stat-grid">
                <div className="stat-card">
                  <b>{stats.reduce((sum, s) => sum + s.attempts, 0)}</b>
                  <span>attempts recorded</span>
                </div>
                <div className="stat-card good">
                  <b>
                    {stats.length
                      ? Math.round(stats.reduce((sum, s) => sum + s.passRate, 0) / stats.length)
                      : 0}
                    %
                  </b>
                  <span>mean pass rate</span>
                </div>
                <div className="stat-card">
                  <b>{CHALLENGES.reduce((sum, c) => sum + c.cases.length, 0)}</b>
                  <span>test cases in the bank</span>
                </div>
                <div className="stat-card">
                  <b>{CHALLENGES.filter((c) => c.cases.some((x) => x.hidden)).length}</b>
                  <span>challenges with hidden cases</span>
                </div>
              </div>

              <div className="pane-bar" style={{ border: '1px solid var(--line)', borderRadius: 4, marginBottom: 14 }}>
                <span className="eyebrow">Reliability of the judge</span>
                <div className="spacer" />
                <button type="button" className="btn btn-sm" onClick={() => void checkReliability()}>
                  Measure current solution (5 runs)
                </button>
              </div>

              {reliability ? (
                <div style={{ marginBottom: 22 }}>
                  <div className="spark" aria-hidden="true">
                    {reliability.times.map((time, index) => (
                      <i
                        key={index}
                        style={{
                          height: `${Math.max(8, (time / Math.max(...reliability.times, 1)) * 100)}%`,
                          background: reliability.passed[index] ? 'var(--lime)' : 'var(--red)',
                        }}
                        title={`run ${index + 1}: ${time}ms, ${reliability.passed[index] ? 'pass' : 'fail'}`}
                      />
                    ))}
                  </div>
                  <table className="plain" style={{ marginTop: 10 }}>
                    <tbody>
                      <tr>
                        <td>Fastest run</td>
                        <td className="num">{Math.min(...reliability.times)}ms</td>
                      </tr>
                      <tr>
                        <td>Slowest run</td>
                        <td className="num">{Math.max(...reliability.times)}ms</td>
                      </tr>
                      <tr>
                        <td>Verdicts</td>
                        <td className="num">
                          {reliability.passed.filter(Boolean).length}/{reliability.passed.length} pass
                        </td>
                      </tr>
                      <tr>
                        <td>Stable</td>
                        <td className="num">
                          {reliability.passed.every(Boolean) || reliability.passed.every((p) => !p) ? 'yes' : 'no'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  <p style={{ fontSize: 11.5, color: 'var(--dim)', marginTop: 8 }}>
                    A stable verdict on the same code is the minimum an assessment needs. Varying judge time does not
                    change a pass, because the limit is checked by terminating the worker rather than by a race.
                  </p>
                </div>
              ) : null}

              <table className="plain">
                <thead>
                  <tr>
                    <th>Challenge</th>
                    <th style={{ textAlign: 'right' }}>Attempts</th>
                    <th style={{ textAlign: 'right' }}>Solved</th>
                    <th style={{ textAlign: 'right' }}>Pass rate</th>
                    <th style={{ textAlign: 'right' }}>Median time</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ color: 'var(--dim)' }}>
                        No submissions yet. Submit a solution and this table fills with your own data.
                      </td>
                    </tr>
                  ) : (
                    stats.map((row) => (
                      <tr key={row.challengeId}>
                        <td>{row.title}</td>
                        <td className="num">{row.attempts}</td>
                        <td className="num">{row.solved}</td>
                        <td className="num">{row.passRate}%</td>
                        <td className="num">{row.medianMs}ms</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : null}

          {view === 'admin' ? (
            <div className="page">
              <h1>Admin</h1>
              <p className="lead">
                The bank, the cases behind each score, and the submissions waiting for a human. Everything is editable
                data in this build; nothing is sent to a server.
              </p>

              <div className="stat-grid">
                <div className="stat-card">
                  <b>{CHALLENGES.length}</b>
                  <span>challenges live</span>
                </div>
                <div className="stat-card">
                  <b>{CHALLENGES.reduce((sum, c) => sum + c.cases.filter((x) => x.hidden).length, 0)}</b>
                  <span>hidden cases</span>
                </div>
                <div className="stat-card">
                  <b>{submissions.length}</b>
                  <span>submissions to review</span>
                </div>
              </div>

              <table className="plain" style={{ marginBottom: 24 }}>
                <thead>
                  <tr>
                    <th>Challenge</th>
                    <th>Difficulty</th>
                    <th style={{ textAlign: 'right' }}>Cases</th>
                    <th style={{ textAlign: 'right' }}>Hidden</th>
                    <th style={{ textAlign: 'right' }}>Limit</th>
                    <th style={{ textAlign: 'right' }}>Points</th>
                  </tr>
                </thead>
                <tbody>
                  {CHALLENGES.map((item) => (
                    <tr key={item.id}>
                      <td>{item.title}</td>
                      <td>
                        <span className={`badge ${item.difficulty}`}>{item.difficulty}</span>
                      </td>
                      <td className="num">{item.cases.length}</td>
                      <td className="num">{item.cases.filter((c) => c.hidden).length}</td>
                      <td className="num">{item.timeLimitMs}ms</td>
                      <td className="num">{challengePoints(item)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="pane-bar" style={{ border: '1px solid var(--line)', borderRadius: 4, marginBottom: 12 }}>
                <span className="eyebrow">Submissions</span>
                <div className="spacer" />
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setSampleLoaded(true);
                    notify('Sample cohort inserted and labelled');
                  }}
                  disabled={sampleLoaded}
                >
                  {sampleLoaded ? 'Sample cohort loaded' : 'Insert sample cohort (demo data)'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => download('submissions.json', JSON.stringify(submissions, null, 2), 'application/json')}
                >
                  Export JSON
                </button>
              </div>

              <table className="plain">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Challenge</th>
                    <th style={{ textAlign: 'right' }}>Score</th>
                    <th style={{ textAlign: 'right' }}>Cases</th>
                    <th>When</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ color: 'var(--dim)' }}>
                        No submissions from this browser yet.
                      </td>
                    </tr>
                  ) : (
                    submissions.map((submission) => (
                      <tr key={submission.id}>
                        <td>{submission.candidate}</td>
                        <td>{submission.challengeTitle}</td>
                        <td className="num">
                          {submission.score}/{submission.maxScore}
                        </td>
                        <td className="num">
                          {submission.passed}/{submission.total}
                        </td>
                        <td className="mono" style={{ fontSize: 11 }}>
                          {new Date(submission.at).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : null}
        </main>
      </div>

      <footer className="footer">
        <span className="live">● local judge</span>
        <span>{challenge.title}</span>
        <span className="spacer" />
        <span>worker isolation · hard time limit {challenge.timeLimitMs}ms</span>
        <span>{submissions.length} submissions stored</span>
      </footer>

      {toast ? (
        <div
          style={{
            position: 'fixed',
            right: 18,
            bottom: 46,
            background: 'var(--ink-4)',
            border: '1px solid var(--line-2)',
            borderLeft: '2px solid var(--lime)',
            padding: '9px 13px',
            borderRadius: 3,
            fontSize: 12.5,
            zIndex: 50,
          }}
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}

function CaseRow({ result, name, hidden }: { result: CaseResult; name: string; hidden: boolean }) {
  return (
    <div className={`case-row ${result.passed ? 'pass' : 'fail'}`}>
      <span className="mark">{result.passed ? '✓' : '✕'}</span>
      <div>
        <div className="name">
          {name} {hidden ? <span className="badge">hidden</span> : null}
        </div>
        <div className="detail">
          {result.passed
            ? `returned ${result.actual}`
            : result.timedOut
              ? 'terminated: the worker exceeded the time limit'
              : `expected ${result.expected} · got ${result.actual}`}
        </div>
      </div>
      <span className="ms">{result.ms}ms</span>
    </div>
  );
}
