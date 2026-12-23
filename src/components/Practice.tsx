import { useEffect, useMemo, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { sql } from '@codemirror/lang-sql';
import { python } from '@codemirror/lang-python';
import topics from '../data/topics.json';
import { DIFFICULTY_ORDER, QUESTIONS } from '../data/questions';
import type { Area, Difficulty, Question, ResultSet, TestResult } from '../data/types';
import { dimensionsFor } from '../lib/skills';
import type { Progress } from '../lib/progress';
import { runSqlTests } from '../runners/sqlRunner';
import { runPythonTests, warmPython } from '../runners/pyRunner';

interface Props {
  trackId: string;
  theme: 'light' | 'dark';
  signedIn: boolean;
  progress: Progress;
  onSubmitted: (q: Question, passed: boolean) => void;
}

const SELECTED_KEY = 'il.selectedQuestion';

export function Practice({ trackId, theme, signedIn, progress, onSubmitted }: Props) {
  const [area, setArea] = useState<'all' | Area>('all');
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all');
  const [selectedId, setSelectedId] = useState<string>(() => localStorage.getItem(SELECTED_KEY) ?? QUESTIONS[0].id);
  const [showList, setShowList] = useState(true);

  useEffect(() => localStorage.setItem(SELECTED_KEY, selectedId), [selectedId]);

  const filtered = useMemo(
    () =>
      QUESTIONS.filter((q) => (area === 'all' || q.area === area) && (difficulty === 'all' || q.difficulty === difficulty)).sort(
        (a, b) => a.area.localeCompare(b.area) || DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty],
      ),
    [area, difficulty],
  );

  const q = QUESTIONS.find((x) => x.id === selectedId) ?? QUESTIONS[0];

  return (
    <div className="practice">
      <aside className={`panel qlist ${showList ? '' : 'collapsed'}`} aria-label="Questions">
        <div className="row between">
          <b>Questions</b>
          <button className="btn ghost small mobile-only" onClick={() => setShowList(!showList)} aria-expanded={showList}>
            {showList ? 'Hide' : 'Show'}
          </button>
        </div>
        <div className="filters">
          <select aria-label="Area" value={area} onChange={(e) => setArea(e.target.value as 'all' | Area)}>
            <option value="all">All areas</option>
            <option value="sql">SQL</option>
            <option value="python">Python</option>
          </select>
          <select aria-label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value as 'all' | Difficulty)}>
            <option value="all">All levels</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
        <ul className="qitems">
          {filtered.map((x) => (
            <li key={x.id}>
              <button
                className={`qitem ${x.id === q.id ? 'active' : ''}`}
                onClick={() => {
                  setSelectedId(x.id);
                  if (window.matchMedia('(max-width: 800px)').matches) setShowList(false);
                }}
                aria-current={x.id === q.id ? 'true' : undefined}
              >
                <span className="qtitle">
                  {progress.solved[x.id] ? <span className="solved" aria-label="Solved">✓ </span> : null}
                  {x.title}
                </span>
                <span className="muted small">
                  {x.area.toUpperCase()} · {x.concept} · <span className={`diff ${x.difficulty}`}>{x.difficulty}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="muted small">Original practice questions. Not real Google interview questions.</p>
      </aside>
      <QuestionView key={q.id} q={q} trackId={trackId} theme={theme} signedIn={signedIn} onSubmitted={onSubmitted} />
    </div>
  );
}

function QuestionView({
  q,
  trackId,
  theme,
  signedIn,
  onSubmitted,
}: {
  q: Question;
  trackId: string;
  theme: 'light' | 'dark';
  signedIn: boolean;
  onSubmitted: (q: Question, passed: boolean) => void;
}) {
  const storageKey = `il.code.${q.id}`;
  const [code, setCode] = useState(() => localStorage.getItem(storageKey) ?? q.starter);
  const [busy, setBusy] = useState<false | 'run' | 'submit'>(false);
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [mode, setMode] = useState<'run' | 'submit'>('run');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => localStorage.setItem(storageKey, code), [storageKey, code]);
  useEffect(() => {
    if (q.area === 'python') warmPython(q.packages ?? []);
  }, [q]);

  const track = topics.tracks.find((t) => t.id === trackId);
  const dims = dimensionsFor(trackId, q)
    .map((id) => track?.dimensions.find((d) => d.id === id)?.name)
    .filter(Boolean);
  const extensions = useMemo(() => [q.area === 'sql' ? sql() : python()], [q.area]);
  const sample = q.area === 'sql' ? q.tests.find((t) => !t.hidden)?.setup ?? [] : [];

  async function run(kind: 'run' | 'submit') {
    setBusy(kind);
    setMode(kind);
    setError(null);
    try {
      const all = kind === 'submit';
      const r = q.area === 'sql' ? await runSqlTests(q, code, all) : await runPythonTests(q, code, all);
      setResults(r);
      if (all) onSubmitted(q, r.length > 0 && r.every((x) => x.passed));
    } catch (e) {
      setError((e as Error).message ?? String(e));
      setResults(null);
    } finally {
      setBusy(false);
    }
  }

  const passed = results?.filter((r) => r.passed).length ?? 0;

  return (
    <section className="qview" aria-label={q.title}>
      <div className="panel">
        <div className="row between wrap">
          <h1 className="qheading">{q.title}</h1>
          <span className="muted small">
            {q.area.toUpperCase()} · <span className={`diff ${q.difficulty}`}>{q.difficulty}</span> · {q.concept}
          </span>
        </div>
        <p className="prompt">{q.prompt}</p>
        {dims.length > 0 && <p className="muted small">Practice topic{dims.length > 1 ? 's' : ''}: {dims.join(', ')}</p>}
        {sample.length > 0 && (
          <details>
            <summary className="small">Sample data (first visible test)</summary>
            <pre className="code-block">{sample.join(';\n') + ';'}</pre>
          </details>
        )}
      </div>

      <div className="panel editor-panel">
        <div className="row between editor-bar">
          <span className="muted small mono">{q.area === 'sql' ? 'query.sql · DuckDB-WASM' : 'solution.py · Pyodide'}</span>
          <div className="row">
            <button className="btn ghost small" onClick={() => { if (confirm('Reset to starter code?')) setCode(q.starter); }}>
              Reset
            </button>
            <button className="btn small" onClick={() => run('run')} disabled={Boolean(busy)}>
              {busy === 'run' ? 'Running…' : 'Run'}
            </button>
            <button className="btn primary small" onClick={() => run('submit')} disabled={Boolean(busy)}>
              {busy === 'submit' ? 'Checking…' : 'Submit'}
            </button>
          </div>
        </div>
        <CodeMirror
          value={code}
          onChange={setCode}
          extensions={extensions}
          theme={theme}
          height="260px"
          indentWithTab={false}
          basicSetup={{ tabSize: 4 }}
          aria-label="Code editor"
        />
      </div>

      <div className="panel" aria-live="polite">
        {busy && q.area === 'python' && !results && <p className="muted small">The first Python run downloads Pyodide (~10 MB), which can take a few seconds.</p>}
        {error && <p className="error-text" role="alert">{error}</p>}
        {!results && !error && <p className="muted small">Run checks visible tests. Submit checks visible and hidden tests{signedIn ? ' and saves your result.' : '. Sign in to save results and streaks.'}</p>}
        {results && (
          <>
            <div className="row between">
              <b>{mode === 'submit' ? 'Submission' : 'Visible tests'}</b>
              <span className={`mono ${passed === results.length ? 'ok-text' : 'error-text'}`}>
                {passed}/{results.length} passed
              </span>
            </div>
            <ul className="results">
              {results.map((r, i) => (
                <li key={i}>
                  <div className={r.passed ? 'ok-text mono' : 'error-text mono'}>
                    {r.passed ? '✓' : '✗'} {r.hidden ? `Hidden test ${i + 1}` : r.name}
                  </div>
                  {!r.passed && r.reason && <div className="small reason">{r.reason}</div>}
                  {!r.hidden && (r.got !== undefined || r.expected !== undefined) && !r.passed && (
                    <div className="compare">
                      <Output label="Your output" value={r.got} />
                      <Output label="Expected" value={r.expected} />
                    </div>
                  )}
                  {r.stdout && <pre className="code-block small">{r.stdout}</pre>}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

function Output({ label, value }: { label: string; value: ResultSet | string | undefined }) {
  return (
    <div className="output">
      <div className="muted small">{label}</div>
      {value === undefined ? (
        <div className="muted small">n/a</div>
      ) : typeof value === 'string' ? (
        <pre className="code-block small">{value}</pre>
      ) : (
        <ResultTable rs={value} />
      )}
    </div>
  );
}

export function ResultTable({ rs }: { rs: ResultSet }) {
  const shown = rs.rows.slice(0, 50);
  return (
    <div className="table-wrap">
      <table className="data">
        <thead>
          <tr>{rs.columns.map((c, i) => <th key={i}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {shown.map((row, i) => (
            <tr key={i}>{row.map((v, j) => <td key={j}>{v === null ? <span className="muted">NULL</span> : String(v)}</td>)}</tr>
          ))}
        </tbody>
      </table>
      {rs.rows.length === 0 && <div className="muted small">(no rows)</div>}
      {rs.rows.length > 50 && <div className="muted small">Showing 50 of {rs.rows.length} rows</div>}
    </div>
  );
}
