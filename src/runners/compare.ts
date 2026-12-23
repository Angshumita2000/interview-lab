import type { ResultSet } from '../data/types';

function valuesEqual(a: unknown, b: unknown): boolean {
  if (a === null || a === undefined || b === null || b === undefined) {
    return (a ?? null) === (b ?? null);
  }
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) || Number.isNaN(b)) return Number.isNaN(a) && Number.isNaN(b);
    return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  }
  return String(a) === String(b);
}

function sortKey(row: unknown[]): string {
  return JSON.stringify(row.map((v) => (typeof v === 'number' ? Number(v.toFixed(6)) : v ?? null)));
}

/** Compares two result sets by position (column names are ignored). */
export function compareResults(expected: ResultSet, got: ResultSet, ordered: boolean): { passed: boolean; reason?: string } {
  if (expected.columns.length !== got.columns.length) {
    return { passed: false, reason: `Expected ${expected.columns.length} column(s), got ${got.columns.length}.` };
  }
  if (expected.rows.length !== got.rows.length) {
    return { passed: false, reason: `Expected ${expected.rows.length} row(s), got ${got.rows.length}.` };
  }
  const e = ordered ? expected.rows : [...expected.rows].sort((x, y) => sortKey(x).localeCompare(sortKey(y)));
  const g = ordered ? got.rows : [...got.rows].sort((x, y) => sortKey(x).localeCompare(sortKey(y)));
  for (let i = 0; i < e.length; i++) {
    for (let c = 0; c < e[i].length; c++) {
      if (!valuesEqual(e[i][c], g[i][c])) {
        const where = ordered ? `Row ${i + 1}` : 'A row';
        return { passed: false, reason: `${where} differs in column ${c + 1} (${expected.columns[c]}).` };
      }
    }
  }
  return { passed: true };
}
