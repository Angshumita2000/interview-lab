import { useState } from 'react';
import { deleteUser, type User } from 'firebase/auth';
import { deleteAllUserData } from '../lib/progress';

export function Privacy({ user }: { user: User | null }) {
  const [state, setState] = useState<'idle' | 'deleting' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  async function remove() {
    if (!user) return;
    if (!confirm('Delete your account and all saved progress? This cannot be undone.')) return;
    setState('deleting');
    try {
      await deleteAllUserData(user.uid);
      await deleteUser(user);
      localStorage.clear();
      setState('done');
    } catch (e) {
      const code = (e as { code?: string }).code;
      setError(
        code === 'auth/requires-recent-login'
          ? 'Your progress was deleted, but for security the account itself needs a fresh sign-in. Sign out, sign in again with a new email link, and press Delete again.'
          : (e as Error).message ?? String(e),
      );
      setState('error');
    }
  }

  return (
    <section className="panel prose">
      <h2>Privacy</h2>
      <p>Interview Lab is an independent practice tool and is not affiliated with Google.</p>
      <h3>What is stored</h3>
      <ul>
        <li>Your email address, held by Firebase Authentication so you can sign in with an email link.</li>
        <li>Your practice progress in Firestore: chosen track, the days you were active, questions solved, and pass/fail submissions. Only you can read it (enforced by security rules).</li>
        <li>Your code drafts and theme, kept in this browser's local storage only.</li>
      </ul>
      <h3>What is not stored</h3>
      <ul>
        <li>Code runs in your browser (Pyodide and DuckDB-WASM). It isn't sent to a server.</li>
        <li>The optional mock interview camera is a local preview. It is never recorded or uploaded; the mock does not access your microphone.</li>
        <li>No ads or third-party analytics.</li>
      </ul>
      <h3>Gemini mock interview</h3>
      <p>When you run a live mock, Interview Lab sends your typed answer and recent transcript messages to Gemini on Vertex AI. Do not enter private information. Interview Lab does not save the transcript to Firestore. It keeps daily usage counters keyed by your account ID to enforce limits. Cloud provider processing and retention depend on how this deployment is configured.</p>
      <h3>Delete your account</h3>
      {!user && <p className="muted">Sign in to delete your account and data.</p>}
      {user && state !== 'done' && (
        <button className="btn danger" onClick={remove} disabled={state === 'deleting'}>
          {state === 'deleting' ? 'Deleting…' : 'Delete my account and data'}
        </button>
      )}
      {state === 'done' && <p className="ok-text">Your account and data have been deleted.</p>}
      {state === 'error' && <p className="error-text" role="alert">{error}</p>}
    </section>
  );
}
