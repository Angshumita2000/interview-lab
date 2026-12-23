import topics from '../data/topics.json';
import { QUESTIONS } from '../data/questions';
import { dimensionsFor } from '../lib/skills';
import { addDays, localDay } from '../lib/streak';
import type { Progress } from '../lib/progress';

const WEEKS = 20;

interface Props {
  trackId: string;
  progress: Progress;
  streaks: { current: number; longest: number };
  signedIn: boolean;
}

export function ProgressView({ trackId, progress, streaks, signedIn }: Props) {
  const track = topics.tracks.find((t) => t.id === trackId)!;
  const today = localDay();

  // Calendar: WEEKS columns x 7 rows, ending this week (Sunday-first).
  const todayDow = new Date().getDay();
  const start = addDays(today, -(WEEKS * 7 - 1) + (6 - todayDow));
  const cells = Array.from({ length: WEEKS * 7 }, (_, i) => addDays(start, i));

  // Per-dimension coverage from coding questions.
  const stats = track.dimensions.map((d) => {
    const qs = QUESTIONS.filter((q) => dimensionsFor(trackId, q).includes(d.id));
    const solved = qs.filter((q) => progress.solved[q.id]).length;
    const failed = qs.reduce((n, q) => n + (progress.failed[q.id] ?? 0), 0);
    return { d, total: qs.length, solved, failed, ratio: qs.length ? solved / qs.length : -1 };
  });
  const plan = stats
    .filter((s) => s.total > 0 && s.solved < s.total)
    .sort((a, b) => a.ratio - b.ratio || b.failed - a.failed)
    .slice(0, 3);

  return (
    <div className="grid-2">
      <section className="panel">
        <div className="row between">
          <h2>Activity</h2>
          <span>
            Current <b className="accent">{streaks.current}</b> · Longest <b>{streaks.longest}</b>
          </span>
        </div>
        {!signedIn && <p className="muted small">Sign in to track streaks.</p>}
        <div className="calendar" role="img" aria-label={`Activity calendar for the last ${WEEKS} weeks`}>
          {cells.map((day) => {
            const a = progress.days[day];
            const n = a ? a.solved + a.mocks : 0;
            const level = n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : 3;
            return <span key={day} className={`cell l${level} ${day > today ? 'future' : ''}`} title={`${day}: ${n}`} />;
          })}
        </div>
        <p className="muted small">A day counts when you pass a submission (or finish a mock, coming in a later stage).</p>
      </section>

      <section className="panel">
        <h2>Plan · weakest first</h2>
        {plan.length === 0 ? (
          <p className="muted">All coding questions for this track are solved. Open-answer practice arrives in the next stage.</p>
        ) : (
          <ol className="plan">
            {plan.map((s) => (
              <li key={s.d.id}>
                <b>{s.d.name}</b>: {s.solved}/{s.total} solved
                {s.failed > 0 ? `, ${s.failed} failed submission${s.failed > 1 ? 's' : ''}` : ''}
              </li>
            ))}
          </ol>
        )}
        <h3>Coverage on {track.name}</h3>
        <table className="data">
          <thead>
            <tr><th>Dimension</th><th>Solved</th></tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.d.id}>
                <td>{s.d.name}</td>
                <td className="mono">{s.total ? `${s.solved}/${s.total}` : <span className="muted">open-answer (next stage)</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
