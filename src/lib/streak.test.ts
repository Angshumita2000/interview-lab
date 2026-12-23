import { describe, expect, it } from 'vitest';
import { addDays, computeStreaks } from './streak';

describe('addDays', () => {
  it('crosses month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  });
});

describe('computeStreaks', () => {
  it('is zero with no activity', () => {
    expect(computeStreaks([], '2026-12-23')).toEqual({ current: 0, longest: 0 });
  });

  it('counts a streak ending today', () => {
    expect(computeStreaks(['2026-12-21', '2026-12-22', '2026-12-23'], '2026-12-23')).toEqual({ current: 3, longest: 3 });
  });

  it('keeps the streak alive when today is not done yet', () => {
    expect(computeStreaks(['2026-12-21', '2026-12-22'], '2026-12-23').current).toBe(2);
  });

  it('breaks after a missed day and tracks the longest run', () => {
    const days = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-12-20', '2026-12-23'];
    expect(computeStreaks(days, '2026-12-23')).toEqual({ current: 1, longest: 4 });
  });
});
