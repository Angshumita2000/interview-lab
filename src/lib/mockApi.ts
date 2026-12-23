import type { User } from 'firebase/auth';

export type Speaker = 'candidate' | 'interviewer';
export type InterviewLine = { speaker: Speaker; text: string };
export type InterviewAction = 'start' | 'clarify' | 'answer';
export type InterviewReply = { reply: string; turnsRemaining: number };

function configuredOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

const origin = configuredOrigin(import.meta.env.VITE_INTERVIEW_API_URL);
export const mockConfigured = origin !== null;
export const MAX_ANSWER = 1400;

export async function requestInterviewTurn(
  user: User,
  track: string,
  kind: InterviewAction,
  message: string,
  transcript: InterviewLine[],
  signal: AbortSignal,
): Promise<InterviewReply> {
  if (!origin) throw new Error('The Gemini interviewer is not configured.');
  const history = transcript.slice(-8).map(({ speaker, text }) => ({ speaker, text: [...text].slice(0, 400).join('').trim() }));
  const idToken = await user.getIdToken();
  if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
  const response = await fetch(`${origin}/v1/interview/turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ track, kind, message, history }),
    credentials: 'omit',
    redirect: 'error',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
    signal,
  });
  const json: unknown = await response.json().catch(() => null);
  const result = json as Partial<InterviewReply> & { detail?: unknown } | null;
  if (!response.ok) {
    throw new Error(typeof result?.detail === 'string' ? result.detail : 'The interviewer is unavailable. Please retry.');
  }
  if (typeof result?.reply !== 'string' || !result.reply.trim() || typeof result.turnsRemaining !== 'number') {
    throw new Error('The interviewer sent an unreadable reply. Please retry.');
  }
  return { reply: result.reply, turnsRemaining: result.turnsRemaining };
}
