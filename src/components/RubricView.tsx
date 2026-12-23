import topics from '../data/topics.json';
import type { TrackChoice } from '../data/types';

export function RubricView({ track: choice }: { track: TrackChoice }) {
  const track = topics.tracks.find((t) => t.id === choice.trackId);
  if (!track) return <p>Choose a practice track to view its topics.</p>;
  return (
    <section className="panel prose">
      <div className="row between wrap">
        <h2>{track.name} · Practice topics</h2>
        {choice.estimate && <span className="tag">Estimate for “{choice.label}”</span>}
      </div>
      <p>Use these topics to plan your practice. This is not an official hiring rubric.</p>
      <ul>
        {track.dimensions.map((topic) => <li key={topic.id}>{topic.name}</li>)}
      </ul>
    </section>
  );
}
