import { useState, type FormEvent } from 'react';
import topics from '../data/topics.json';
import { matchRole } from '../lib/roles';
import type { TrackChoice } from '../data/types';

export function TrackPicker({ value, onChange }: { value: TrackChoice; onChange: (t: TrackChoice) => void }) {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');

  function apply(input: string) {
    const exact = topics.tracks.find((t) => t.name.toLowerCase() === input.trim().toLowerCase());
    const choice = exact ? { trackId: exact.id, label: exact.name, estimate: false } : matchRole(input);
    if (!choice) {
      setMsg('No close match. Pick one of the six tracks.');
      return;
    }
    setMsg('');
    setText('');
    onChange(choice);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    apply(text);
  }

  return (
    <form className="track-picker" onSubmit={submit}>
      <label htmlFor="track-select" className="muted">Track</label>
      <select
        id="track-select"
        value={value.trackId}
        onChange={(e) => {
          const t = topics.tracks.find((x) => x.id === e.target.value)!;
          onChange({ trackId: t.id, label: t.name, estimate: false });
        }}
      >
        {topics.tracks.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
            {value.estimate && value.trackId === t.id ? ' (estimate)' : ''}
          </option>
        ))}
      </select>
      <input
        aria-label="Or type a role"
        placeholder="or type a role…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="role-input"
      />
      {msg && <span className="error-text small" role="status">{msg}</span>}
    </form>
  );
}
