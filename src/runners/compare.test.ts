import { describe, expect, it } from 'vitest';
import { compareResults } from './compare';

const rs = (rows: unknown[][], columns = ['a', 'b']) => ({ columns, rows });

describe('compareResults', () => {
  it('passes identical ordered results', () => {
    expect(compareResults(rs([[1, 'x'], [2, 'y']]), rs([[1, 'x'], [2, 'y']]), true).passed).toBe(true);
  });

  it('ignores column names and tolerates float noise', () => {
    expect(compareResults(rs([[0.3, 'x']]), rs([[0.1 + 0.2, 'x']], ['p', 'q']), true).passed).toBe(true);
  });

  it('fails on wrong order when order matters, passes when it does not', () => {
    const e = rs([[1, 'x'], [2, 'y']]);
    const g = rs([[2, 'y'], [1, 'x']]);
    expect(compareResults(e, g, true).passed).toBe(false);
    expect(compareResults(e, g, false).passed).toBe(true);
  });

  it('reports column and row count mismatches', () => {
    expect(compareResults(rs([[1, 2]]), rs([[1]], ['a']), true).reason).toMatch(/column/);
    expect(compareResults(rs([[1, 2]]), rs([]), true).reason).toMatch(/row/);
  });

  it('treats null as equal only to null', () => {
    expect(compareResults(rs([[null, 1]]), rs([[null, 1]]), true).passed).toBe(true);
    expect(compareResults(rs([[null, 1]]), rs([[0, 1]]), true).passed).toBe(false);
  });
});
