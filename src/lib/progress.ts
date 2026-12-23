import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import { localDay } from './streak';
import type { Question, TrackChoice } from '../data/types';

export interface DayActivity {
  solved: number;
  mocks: number;
}

export interface Progress {
  days: Record<string, DayActivity>;
  /** questionId -> day first solved */
  solved: Record<string, string>;
  /** questionId -> number of failed submissions */
  failed: Record<string, number>;
  track: TrackChoice | null;
}

export const emptyProgress = (): Progress => ({ days: {}, solved: {}, failed: {}, track: null });

function requireDb() {
  if (!db) throw new Error('Firestore is not configured.');
  return db;
}

export async function loadProgress(uid: string): Promise<Progress> {
  const fs = requireDb();
  const [profile, days, solved, attempts] = await Promise.all([
    getDoc(doc(fs, 'users', uid)),
    getDocs(collection(fs, 'users', uid, 'days')),
    getDocs(collection(fs, 'users', uid, 'solved')),
    getDocs(collection(fs, 'users', uid, 'attempts')),
  ]);
  const p = emptyProgress();
  const t = profile.data()?.track;
  if (t && typeof t.trackId === 'string') p.track = t as TrackChoice;
  days.forEach((d) => {
    const v = d.data();
    p.days[d.id] = { solved: Number(v.solved ?? 0), mocks: Number(v.mocks ?? 0) };
  });
  solved.forEach((d) => {
    p.solved[d.id] = String(d.data().day ?? '');
  });
  attempts.forEach((d) => {
    const v = d.data();
    if (!v.passed) p.failed[v.questionId] = (p.failed[v.questionId] ?? 0) + 1;
  });
  return p;
}

export async function saveTrack(uid: string, track: TrackChoice): Promise<void> {
  await setDoc(doc(requireDb(), 'users', uid), { track, updatedAt: serverTimestamp() }, { merge: true });
}

/** Records a submission. A passing submission counts toward today's streak. */
export async function recordSubmission(uid: string, q: Question, passed: boolean): Promise<string> {
  const fs = requireDb();
  const day = localDay();
  await addDoc(collection(fs, 'users', uid, 'attempts'), {
    questionId: q.id,
    area: q.area,
    passed,
    day,
    at: serverTimestamp(),
  });
  if (passed) {
    await setDoc(doc(fs, 'users', uid, 'days', day), { solved: increment(1), updatedAt: serverTimestamp() }, { merge: true });
    const solvedRef = doc(fs, 'users', uid, 'solved', q.id);
    const existing = await getDoc(solvedRef);
    if (!existing.exists()) await setDoc(solvedRef, { day, area: q.area, at: serverTimestamp() });
  }
  return day;
}

/** Deletes every document under users/{uid}. */
export async function deleteAllUserData(uid: string): Promise<void> {
  const fs = requireDb();
  for (const sub of ['days', 'solved', 'attempts']) {
    const snap = await getDocs(collection(fs, 'users', uid, sub));
    const docs = snap.docs;
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(fs);
      docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  }
  await deleteDoc(doc(fs, 'users', uid));
}
