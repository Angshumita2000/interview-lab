import type { Question } from '../data/types';

/**
 * Which rubric dimension(s) each kind of practice question counts toward, per
 * track. Dimension ids come from rubrics.json. Dimensions not listed here are
 * practised through open-answer questions (added in stage 2).
 */
const MAP: Record<string, { sql: string[]; python: string[]; stats: string[]; abuse: string[] }> = {
  'engineering-analyst': {
    sql: ['data-extraction-manipulation'],
    python: ['data-extraction-manipulation'],
    stats: ['statistical-analysis'],
    abuse: ['abuse-practices'],
  },
  'data-engineer': {
    sql: ['data-analysis'],
    python: ['software-engineering'],
    stats: ['data-analysis'],
    abuse: [],
  },
  'data-science-research': {
    sql: ['ds-programming'],
    python: ['ds-programming', 'code-comprehension'],
    stats: ['statistical-analysis'],
    abuse: [],
  },
  'data-analyst-business': {
    sql: ['data-extraction'],
    python: ['data-analysis'],
    stats: ['data-analysis'],
    abuse: [],
  },
  'data-science-business': {
    sql: ['coding-programming'],
    python: ['coding-programming'],
    stats: ['statistics-ml'],
    abuse: [],
  },
  'marketing-research': {
    sql: ['programming'],
    python: ['programming'],
    stats: ['data-analysis-statistics'],
    abuse: [],
  },
};

export function dimensionsFor(trackId: string, q: Question): string[] {
  const m = MAP[trackId];
  if (!m) return [];
  const ids = [...m[q.area]];
  if (q.tags.includes('stats')) ids.push(...m.stats);
  if (q.tags.includes('abuse')) ids.push(...m.abuse);
  return [...new Set(ids)];
}

export const SKILL_MAP = MAP;
