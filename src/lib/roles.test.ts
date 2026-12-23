import { describe, expect, it } from 'vitest';
import { matchRole } from './roles';

describe('matchRole', () => {
  it('maps source track names exactly', () => {
    expect(matchRole('Data Engineer')).toEqual({ trackId: 'data-engineer', label: 'Data Engineer', estimate: false });
    expect(matchRole('Data Analyst (Business)')?.trackId).toBe('data-analyst-business');
    expect(matchRole('Marketing Research, Insights, and Analytics')?.estimate).toBe(false);
  });

  it('labels other roles as estimates', () => {
    expect(matchRole('Fraud analyst')).toMatchObject({ trackId: 'engineering-analyst', estimate: true });
    expect(matchRole('Product Analyst')).toMatchObject({ trackId: 'data-analyst-business', estimate: true });
    expect(matchRole('Brand manager')).toMatchObject({ trackId: 'marketing-research', estimate: true });
    expect(matchRole('ML engineer')).toMatchObject({ trackId: 'data-science-business', estimate: true });
  });

  it('returns null when nothing matches', () => {
    expect(matchRole('xyz')).toBeNull();
    expect(matchRole('   ')).toBeNull();
  });
});
