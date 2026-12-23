import * as duckdb from '@duckdb/duckdb-wasm';
import type { Question, ResultSet, TestResult } from '../data/types';
import { compareResults } from './compare';

let dbPromise: Promise<duckdb.AsyncDuckDB> | null = null;

/** Lazily starts DuckDB-WASM, loading the engine from jsDelivr. */
export function getDuckDB(): Promise<duckdb.AsyncDuckDB> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const bundle = await duckdb.selectBundle(duckdb.getJsDelivrBundles());
      const workerUrl = URL.createObjectURL(
        new Blob([`importScripts("${bundle.mainWorker!}");`], { type: 'text/javascript' }),
      );
      const worker = new Worker(workerUrl);
      const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker);
      await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
      URL.revokeObjectURL(workerUrl);
      await db.open({ query: { castBigIntToDouble: true, castDecimalToDouble: true } });
      return db;
    })();
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function formatTimestamp(ms: number, dateOnly: boolean): string {
  const d = new Date(ms);
  const date = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  if (dateOnly) return date;
  return `${date} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

/** Converts Arrow cell values into plain JSON-friendly values. */
export function normalizeValue(v: unknown, type: string): unknown {
  if (v === null || v === undefined) return null;
  if (typeof v === 'bigint') return Number(v);
  const isDate = type.startsWith('Date');
  const isTs = type.startsWith('Timestamp');
  if (v instanceof Date) return formatTimestamp(v.getTime(), isDate);
  if (typeof v === 'number' && (isDate || isTs)) return formatTimestamp(v, isDate);
  if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return v;
  // 128-bit integers can arrive as 4 x uint32 words (little-endian).
  if (v instanceof Uint32Array && v.length === 4) {
    let x = 0n;
    for (let i = 3; i >= 0; i--) x = (x << 32n) + BigInt(v[i]);
    if (x >= 1n << 127n) x -= 1n << 128n;
    return Number(x);
  }
  return JSON.stringify(v, (_k, val) => (typeof val === 'bigint' ? Number(val) : val));
}

type Conn = duckdb.AsyncDuckDBConnection;

async function query(conn: Conn, sql: string): Promise<ResultSet> {
  const table = await conn.query(sql);
  const fields = table.schema.fields.map((f) => ({ name: f.name, type: String(f.type) }));
  const rows: unknown[][] = [];
  for (let i = 0; i < table.numRows; i++) {
    const row: unknown[] = [];
    for (let c = 0; c < fields.length; c++) {
      row.push(normalizeValue(table.getChildAt(c)?.get(i), fields[c].type));
    }
    rows.push(row);
  }
  return { columns: fields.map((f) => f.name), rows };
}

/** Runs setup + query inside a transaction that is always rolled back. */
async function runIsolated(conn: Conn, setup: string[], sql: string): Promise<ResultSet> {
  await conn.query('BEGIN TRANSACTION');
  try {
    for (const stmt of setup) await conn.query(stmt);
    return await query(conn, sql);
  } finally {
    try {
      await conn.query('ROLLBACK');
    } catch {
      /* transaction already closed */
    }
  }
}

function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

export function cleanUserSql(sql: string): string {
  return sql.trim().replace(/;+\s*$/, '');
}

export async function runSqlTests(q: Question, userSql: string, includeHidden: boolean): Promise<TestResult[]> {
  const db = await getDuckDB();
  const conn = await db.connect();
  const user = cleanUserSql(userSql);
  const results: TestResult[] = [];
  try {
    for (const t of q.tests.filter((x) => includeHidden || !x.hidden)) {
      const setup = t.setup ?? [];
      let expected: ResultSet;
      try {
        expected = await runIsolated(conn, setup, q.reference);
      } catch (e) {
        results.push({ name: t.name, hidden: t.hidden, passed: false, reason: `Reference error: ${errorMessage(e)}` });
        continue;
      }
      try {
        const got = await runIsolated(conn, setup, user);
        const cmp = compareResults(expected, got, Boolean(q.ordered));
        results.push({
          name: t.name,
          hidden: t.hidden,
          passed: cmp.passed,
          reason: cmp.reason,
          got: t.hidden ? undefined : got,
          expected: t.hidden ? undefined : expected,
        });
      } catch (e) {
        results.push({
          name: t.name,
          hidden: t.hidden,
          passed: false,
          reason: errorMessage(e),
          expected: t.hidden ? undefined : expected,
        });
      }
    }
  } finally {
    await conn.close();
  }
  return results;
}
