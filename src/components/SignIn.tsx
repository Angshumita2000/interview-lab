import { useState, type FormEvent } from 'react';
import { sendSignInLink } from '../lib/firebase';

export function SignIn() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setState('sending');
    try {
      await sendSignInLink(email.trim());
      setState('sent');
    } catch (err) {
      setError((err as Error).message ?? String(err));
      setState('error');
    }
  }

  if (!open) {
    return (
      <button className="btn primary" onClick={() => setOpen(true)}>
        Sign in
      </button>
    );
  }

  return (
    <div className="popover" role="dialog" aria-label="Sign in with email link">
      {state === 'sent' ? (
        <p>
          Check <b>{email}</b> for a sign-in link. Open it in this browser.
        </p>
      ) : (
        <form onSubmit={submit} className="stack">
          <label htmlFor="signin-email">Email</label>
          <input
            id="signin-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <div className="row">
            <button className="btn primary" type="submit" disabled={state === 'sending'}>
              {state === 'sending' ? 'Sending…' : 'Email me a link'}
            </button>
            <button className="btn ghost" type="button" onClick={() => setOpen(false)}>
              Cancel
            </button>
          </div>
          {state === 'error' && <p className="error-text" role="alert">{error}</p>}
          <p className="muted small">No password. We store your email and practice progress only. See Privacy.</p>
        </form>
      )}
    </div>
  );
}
