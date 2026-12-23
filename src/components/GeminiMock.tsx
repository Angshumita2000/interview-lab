import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { MAX_ANSWER, mockConfigured, requestInterviewTurn, type InterviewAction, type InterviewLine } from '../lib/mockApi';

const DURATION_MS = 45 * 60 * 1000;

function Avatar({ talking }: { talking: boolean }) {
  return (
    <svg className={`mock-avatar${talking ? ' speaking' : ''}`} viewBox="0 0 140 150" aria-hidden="true">
      <path d="M21 134c8-17 19-24 33-28l1-13m64 41c-8-17-19-24-33-28l-1-13M43 72V48c0-17 11-29 27-29s27 12 27 29v24c0 17-11 29-27 29S43 89 43 72Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M43 48c13 4 28 1 35-10 6 8 14 11 20 11M67 65l-3 11h6" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="56" cy="67" r="2" fill="currentColor" /><circle cx="82" cy="67" r="2" fill="currentColor" />
      <path className="mock-mouth" d="M62 86q8 4 16 0" stroke="var(--accent)" strokeWidth="2" fill="none" />
    </svg>
  );
}

export function GeminiMock({ user, trackId, trackName }: { user: User | null; trackId: string; trackName: string }) {
  const [lines, setLines] = useState<InterviewLine[]>([]);
  const [answer, setAnswer] = useState('');
  const [session, setSession] = useState<{ trackId: string; trackName: string; deadline: number } | null>(null);
  const [remainingTime, setRemainingTime] = useState(DURATION_MS / 1000);
  const [turnsLeft, setTurnsLeft] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [talking, setTalking] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraNote, setCameraNote] = useState('');
  const request = useRef<AbortController | null>(null);
  const camera = useRef<MediaStream | null>(null);
  const cameraTicket = useRef(0);
  const voiceTicket = useRef(0);
  const video = useRef<HTMLVideoElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  const stopCamera = () => {
    cameraTicket.current++;
    camera.current?.getTracks().forEach((track) => track.stop());
    camera.current = null;
    if (video.current) video.current.srcObject = null;
    setCameraOn(false);
  };
  const stopSpeech = () => {
    voiceTicket.current++;
    window.speechSynthesis?.cancel();
    setTalking(false);
  };
  useEffect(() => () => {
    request.current?.abort();
    cameraTicket.current++;
    voiceTicket.current++;
    camera.current?.getTracks().forEach((track) => track.stop());
    window.speechSynthesis?.cancel();
  }, []);

  const finish = (reason: string) => {
    request.current?.abort();
    request.current = null;
    stopCamera();
    stopSpeech();
    setSession(null);
    setPending(false);
    setStatus(reason);
  };

  useEffect(() => {
    if (!session) return;
    const tick = () => setRemainingTime(Math.max(0, Math.ceil((session.deadline - Date.now()) / 1000)));
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [session]);
  useEffect(() => {
    if (session && remainingTime === 0) finish('Time is up. Your transcript is below.');
    // finish only resets this session and local media.
  }, [session, remainingTime]);

  useEffect(() => {
    if (cameraOn && camera.current && video.current) video.current.srcObject = camera.current;
  }, [cameraOn]);

  const toggleCamera = async () => {
    if (cameraOn) {
      stopCamera();
      setCameraNote('Camera off.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraNote('Camera unavailable in this browser. The interview still works in text.');
      return;
    }
    const ticket = ++cameraTicket.current;
    setCameraNote('Waiting for camera permission…');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (ticket !== cameraTicket.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      camera.current = stream;
      setCameraOn(true);
      setCameraNote('Local preview only. No recording or upload.');
    } catch {
      if (ticket === cameraTicket.current) setCameraNote('Camera unavailable or declined. Continue in text.');
    }
  };

  const latestReply = lines.filter((line) => line.speaker === 'interviewer').at(-1)?.text;
  const readAloud = () => {
    if (talking) {
      stopSpeech();
      return;
    }
    if (!latestReply) return;
    const voice = window.speechSynthesis?.getVoices().find((candidate) => candidate.localService && candidate.lang.toLowerCase().startsWith('en'));
    if (!voice) {
      setStatus('No local English voice is available. Read the reply in the transcript.');
      return;
    }
    const ticket = ++voiceTicket.current;
    const speech = new SpeechSynthesisUtterance(latestReply);
    speech.voice = voice;
    speech.lang = voice.lang;
    const done = () => { if (ticket === voiceTicket.current) setTalking(false); };
    speech.onend = done;
    speech.onerror = done;
    setTalking(true);
    window.speechSynthesis.speak(speech);
  };

  async function send(kind: InterviewAction) {
    if (!user || !mockConfigured || request.current || (!session && kind !== 'start')) return;
    const text = kind === 'start' ? '' : answer.trim();
    if (kind !== 'start' && (!text || [...text].length > MAX_ANSWER)) {
      setError('Enter a short question or answer first.');
      input.current?.focus();
      return;
    }
    const selectedTrack = session ?? { trackId, trackName };
    const history = kind === 'start' ? [] : lines;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError('');
    setStatus('');
    const timeout = window.setTimeout(() => controller.abort('timeout'), 35_000);
    try {
      const result = await requestInterviewTurn(user, selectedTrack.trackId, kind, text, history, controller.signal);
      if (controller.signal.aborted) return;
      const turn: InterviewLine[] = kind === 'start' ? [] : [{ speaker: 'candidate', text }];
      setLines([...history, ...turn, { speaker: 'interviewer', text: result.reply }]);
      setTurnsLeft(result.turnsRemaining);
      setAnswer('');
      if (kind === 'start') {
        setRemainingTime(DURATION_MS / 1000);
        setSession({ ...selectedTrack, deadline: Date.now() + DURATION_MS });
      }
    } catch (err) {
      if (controller.signal.reason === 'timeout') setError('The interviewer took too long to respond. You can retry.');
      else if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'The interviewer did not respond.');
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        setPending(false);
      }
    }
  }

  const mm = String(Math.floor(remainingTime / 60)).padStart(2, '0');
  const ss = String(remainingTime % 60).padStart(2, '0');
  return (
    <section className="gemini-mock" aria-labelledby="mock-heading">
      <header className="mock-header">
        <h1 id="mock-heading">Gemini mock interview</h1>
        <p className="muted">{session?.trackName ?? trackName} · 45 minutes · No hints</p>
      </header>
      {!mockConfigured ? <p className="banner">The live interviewer has not been configured. Practice is still available.</p> : !user ?
        <p className="banner">Sign in from the top bar to start a live mock.</p> : null}
      <div className="mock-layout">
        <aside className="mock-media" aria-label="Interview controls">
          <Avatar talking={talking} />
          <p className="mono small muted">Gemini interviewer</p>
          <p className="mono mock-clock" aria-label={`${mm} minutes and ${ss} seconds remaining`}>{mm}:{ss}</p>
          <div className="row wrap">
            <button className="btn primary" disabled={pending || Boolean(session) || !mockConfigured || !user} onClick={() => void send('start')}>Start mock</button>
            <button className="btn" disabled={!session && !pending} onClick={() => finish('Mock ended. Your transcript is below.')}>{pending && !session ? 'Cancel' : 'End mock'}</button>
          </div>
          <div className="row wrap mock-actions">
            <button className="btn ghost" disabled={!latestReply} onClick={readAloud}>{talking ? 'Stop reading' : 'Read aloud'}</button>
            <button className="btn ghost" disabled={!session} onClick={() => void toggleCamera()}>{cameraOn ? 'Turn camera off' : 'Turn camera on'}</button>
          </div>
          <p className="small muted" role="status">{cameraNote || 'Camera optional. This app does not ask for microphone access.'}</p>
          <video className="mock-camera" ref={video} autoPlay playsInline muted hidden={!cameraOn} aria-label="Your local camera preview" />
        </aside>
        <div className="mock-conversation">
          <h2>Transcript</h2>
          <p className="small muted">Your text and recent turns are sent to Gemini on Vertex AI. Don’t include private information. Camera video stays in your browser.</p>
          <ol className="mock-transcript" aria-live="polite" aria-relevant="additions">
            {lines.map((line, index) => <li key={index}>
              <b>{line.speaker === 'candidate' ? 'You' : 'Interviewer'}</b>
              <p>{line.text}</p>
            </li>)}
          </ol>
          {pending && <p role="status">Gemini is responding…</p>}
          {error && <p className="error-text" role="alert">{error}</p>}
          {status && <p role="status">{status}</p>}
          {turnsLeft !== null && <p className="small muted">{turnsLeft} of your daily AI turns left. Shared limits also apply.</p>}
          {session && <div className="mock-answer">
            <label htmlFor="mock-answer">Your question or answer</label>
            <textarea ref={input} id="mock-answer" value={answer} maxLength={MAX_ANSWER} onChange={(event) => setAnswer(event.target.value)} />
            <div className="row wrap">
              <button className="btn" disabled={pending || !answer.trim() || turnsLeft === 0} onClick={() => void send('clarify')}>Ask a clarification</button>
              <button className="btn primary" disabled={pending || !answer.trim() || turnsLeft === 0} onClick={() => void send('answer')}>Send answer</button>
            </div>
          </div>}
        </div>
      </div>
    </section>
  );
}
