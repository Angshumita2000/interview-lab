import type { Question, TestResult } from '../data/types';
import HARNESS from './harness.py?raw';

const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';

// Runs in a Web Worker so long or infinite loops never freeze the page.
const WORKER_SRC = `
importScripts('${PYODIDE_URL}pyodide.js');
let pyodide = null;
const ready = loadPyodide({ indexURL: '${PYODIDE_URL}' }).then((p) => { pyodide = p; });
const loaded = new Set();
self.onmessage = async (e) => {
  const { id, code, globals, packages } = e.data;
  try {
    await ready;
    const need = (packages || []).filter((p) => !loaded.has(p));
    if (need.length) {
      await pyodide.loadPackage(need);
      need.forEach((p) => loaded.add(p));
    }
    self.postMessage({ id, type: 'started' });
    const ns = pyodide.toPy(globals || {});
    try {
      const result = await pyodide.runPythonAsync(code, { globals: ns });
      self.postMessage({ id, type: 'done', ok: true, result: result === undefined ? null : String(result) });
    } finally {
      ns.destroy();
    }
  } catch (err) {
    self.postMessage({ id, type: 'done', ok: false, error: String((err && err.message) || err) });
  }
};
`;

interface Pending {
  resolve: (v: string | null) => void;
  reject: (e: Error) => void;
  onStarted: () => void;
}

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, Pending>();

function resetWorker(reason: string) {
  worker?.terminate();
  worker = null;
  for (const p of pending.values()) p.reject(new Error(reason));
  pending.clear();
}

function getWorker(): Worker {
  if (!worker) {
    const url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = (e: MessageEvent) => {
      const msg = e.data;
      const p = pending.get(msg.id);
      if (!p) return;
      if (msg.type === 'started') {
        p.onStarted();
        return;
      }
      pending.delete(msg.id);
      if (msg.ok) p.resolve(msg.result);
      else p.reject(new Error(msg.error));
    };
    worker.onerror = (e) => resetWorker(`Python worker failed: ${e.message}`);
  }
  return worker;
}

/** Starts downloading Pyodide in the background. */
export function warmPython(packages: string[] = []): void {
  void runPython('None', {}, packages).catch(() => undefined);
}

export function runPython(
  code: string,
  globals: Record<string, string>,
  packages: string[] = [],
  runTimeoutMs = 15000,
): Promise<string | null> {
  const w = getWorker();
  const id = ++seq;
  return new Promise((resolve, reject) => {
    let timer = window.setTimeout(() => resetWorker('Loading Python timed out. Check your connection and try again.'), 180000);
    const clear = () => window.clearTimeout(timer);
    pending.set(id, {
      resolve: (v) => {
        clear();
        resolve(v);
      },
      reject: (e) => {
        clear();
        reject(e);
      },
      onStarted: () => {
        clear();
        timer = window.setTimeout(
          () => resetWorker(`Stopped after ${runTimeoutMs / 1000}s. Check for an infinite loop.`),
          runTimeoutMs,
        );
      },
    });
    w.postMessage({ id, code, globals, packages });
  });
}

export async function runPythonTests(q: Question, userCode: string, includeHidden: boolean): Promise<TestResult[]> {
  const tests = q.tests
    .filter((t) => includeHidden || !t.hidden)
    .map((t) => ({ name: t.name, hidden: t.hidden, input: t.input ?? '()' }));
  const out = await runPython(
    HARNESS,
    {
      USER_SRC: userCode,
      REF_SRC: q.reference,
      FN: q.fn ?? 'solve',
      SETUP: q.pySetup ?? '',
      TESTS_JSON: JSON.stringify(tests),
    },
    q.packages ?? [],
  );
  return JSON.parse(out ?? '[]') as TestResult[];
}
