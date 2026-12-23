import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import topics from './data/topics.json';
import { auth, completeSignInFromLink, firebaseConfigured } from './lib/firebase';
import { emptyProgress, loadProgress, recordSubmission, saveTrack, type Progress as ProgressData } from './lib/progress';
import { computeStreaks, localDay } from './lib/streak';
import type { Question, TrackChoice } from './data/types';
import { SignIn } from './components/SignIn';
import { TrackPicker } from './components/TrackPicker';
import { Practice } from './components/Practice';
import { ProgressView } from './components/ProgressView';
import { RubricView } from './components/RubricView';
import { Privacy } from './components/Privacy';
import { GeminiMock } from './components/GeminiMock';

type Route = 'practice' | 'mock' | 'progress' | 'rubric' | 'privacy';
const ROUTES: { id: Route; label: string }[] = [
  { id: 'practice', label: 'Practice' },
  { id: 'mock', label: 'Video mock' },
  { id: 'progress', label: 'Progress' },
  { id: 'rubric', label: 'Topics' },
  { id: 'privacy', label: 'Privacy' },
];

function readRoute(): Route {
  const r = window.location.hash.replace(/^#\/?/, '');
  return (ROUTES.find((x) => x.id === r)?.id ?? 'practice') as Route;
}

const TRACK_KEY = 'il.track';
const DEFAULT_TRACK: TrackChoice = { trackId: 'data-analyst-business', label: 'Data Analyst (Business)', estimate: false };

function readStoredTrack(): TrackChoice {
  try {
    const t = JSON.parse(localStorage.getItem(TRACK_KEY) ?? 'null');
    if (t && topics.tracks.some((x) => x.id === t.trackId)) return t;
  } catch {
    /* ignore */
  }
  return DEFAULT_TRACK;
}

export function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [theme, setTheme] = useState<'light' | 'dark'>(
    () => (document.documentElement.getAttribute('data-theme') as 'light' | 'dark') ?? 'light',
  );
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!firebaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profile, setProfile] = useState<{ uid: string; data: ProgressData } | null>(null);
  const progress = useMemo(() => profile && profile.uid === user?.uid ? profile.data : emptyProgress(), [profile, user?.uid]);
  const [track, setTrack] = useState<TrackChoice>(readStoredTrack);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('il.theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!auth) return;
    completeSignInFromLink().catch((e) => setAuthError(`Sign-in link failed: ${e.message ?? e}`));
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
  }, []);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setTrack(readStoredTrack());
      return;
    }
    let active = true;
    loadProgress(user.uid)
      .then((p) => {
        if (!active) return;
        setProfile({ uid: user.uid, data: p });
        if (p.track && topics.tracks.some((t) => t.id === p.track!.trackId)) setTrack(p.track);
      })
      .catch((e) => { if (active) setSaveError(`Could not load your progress: ${e.message ?? e}`); });
    return () => { active = false; };
  }, [user]);

  const chooseTrack = useCallback(
    (t: TrackChoice) => {
      setTrack(t);
      localStorage.setItem(TRACK_KEY, JSON.stringify(t));
      if (user) saveTrack(user.uid, t).catch((e) => setSaveError(`Could not save track: ${e.message ?? e}`));
    },
    [user],
  );

  const onSubmitted = useCallback(
    async (q: Question, passed: boolean) => {
      if (!user) return;
      try {
        const day = await recordSubmission(user.uid, q, passed);
        setProfile((previous) => {
          if (previous?.uid !== user.uid) return previous;
          const p = previous.data;
          const next = { ...p, days: { ...p.days }, solved: { ...p.solved }, failed: { ...p.failed } };
          if (passed) {
            const d = next.days[day] ?? { solved: 0, mocks: 0 };
            next.days[day] = { ...d, solved: d.solved + 1 };
            if (!next.solved[q.id]) next.solved[q.id] = day;
          } else {
            next.failed[q.id] = (next.failed[q.id] ?? 0) + 1;
          }
          return { uid: user.uid, data: next };
        });
      } catch (e) {
        setSaveError(`Could not save your result: ${(e as Error).message ?? e}`);
      }
    },
    [user],
  );

  const streaks = useMemo(() => {
    const active = Object.entries(progress.days)
      .filter(([, v]) => v.solved > 0 || v.mocks > 0)
      .map(([d]) => d);
    return computeStreaks(active, localDay());
  }, [progress.days]);

  return (
    <div className="app">
      <a className="skip" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">&gt;_</span>
          <span>Interview Lab</span>
        </div>
        <TrackPicker value={track} onChange={chooseTrack} />
        <nav aria-label="Main" className="nav">
          {ROUTES.map((r) => (
            <a key={r.id} href={`#/${r.id}`} aria-current={route === r.id ? 'page' : undefined}>
              {r.label}
            </a>
          ))}
        </nav>
        <div className="topbar-right">
          {user && (
            <span className="streak" title="Current streak / longest streak">
              Streak <b>{streaks.current}</b> · best {streaks.longest}
            </span>
          )}
          <button
            className="btn ghost"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          {firebaseConfigured && authReady && (user ? (
            <span className="user">
              <span className="muted email">{user.email}</span>
              <button className="btn ghost" onClick={() => auth && signOut(auth)}>Sign out</button>
            </span>
          ) : (
            <SignIn />
          ))}
        </div>
      </header>

      {!firebaseConfigured && (
        <div className="banner">Sign-in isn't configured in this build, so progress isn't saved. Practice still works.</div>
      )}
      {authError && <div className="banner error" role="alert">{authError}</div>}
      {saveError && (
        <div className="banner error" role="alert">
          {saveError} <button className="btn ghost small" onClick={() => setSaveError(null)}>Dismiss</button>
        </div>
      )}
      {track.estimate && (
        <div className="banner">
          “{track.label}” isn't one of the six practice tracks. Showing <b>{topics.tracks.find((t) => t.id === track.trackId)?.name}</b> as an <b>estimate</b>.
        </div>
      )}

      <main id="main" className="main">
        {route === 'practice' && (
          <Practice trackId={track.trackId} theme={theme} signedIn={Boolean(user)} progress={progress} onSubmitted={onSubmitted} />
        )}
        {route === 'mock' && (
          <GeminiMock key={user?.uid ?? 'guest'} user={user} trackId={track.trackId}
            trackName={topics.tracks.find((topic) => topic.id === track.trackId)?.name ?? track.label} />
        )}
        {route === 'progress' && <ProgressView trackId={track.trackId} progress={progress} streaks={streaks} signedIn={Boolean(user)} />}
        {route === 'rubric' && <RubricView track={track} />}
        {route === 'privacy' && <Privacy user={user} />}
      </main>

      <footer className="footer">
        Interview Lab is an independent practice tool and is <b>not affiliated with Google</b>. Practice questions are original
        and are not real Google interview questions.
      </footer>
    </div>
  );
}
