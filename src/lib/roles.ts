import type { TrackChoice } from '../data/types';

export const TRACK_IDS = [
  'engineering-analyst',
  'data-engineer',
  'data-science-research',
  'data-analyst-business',
  'data-science-business',
  'marketing-research',
] as const;

/** Names that map exactly to a source track (not an estimate). */
const EXACT: Record<string, string> = {
  'engineering analyst': 'engineering-analyst',
  'data engineer': 'data-engineer',
  'data science research': 'data-science-research',
  'data analyst business': 'data-analyst-business',
  'data analyst': 'data-analyst-business',
  'data science business': 'data-science-business',
  'marketing research insights and analytics': 'marketing-research',
  'marketing research insights analytics': 'marketing-research',
  'marketing research': 'marketing-research',
};

/** Keyword weights used to map other roles to the closest track (labelled as an estimate). */
const KEYWORDS: Record<string, Record<string, number>> = {
  'engineering-analyst': {
    fraud: 2, abuse: 2, spam: 2, trust: 1, safety: 1, integrity: 2, risk: 1, security: 1,
    'trust and safety': 3, 'engineering analyst': 3,
  },
  'data-engineer': {
    engineer: 1, pipeline: 2, pipelines: 2, etl: 2, platform: 1, infrastructure: 1,
    warehouse: 1, backend: 1, 'software engineer': 2, 'analytics engineer': 2,
  },
  'data-science-research': {
    research: 2, researcher: 2, quant: 1, statistician: 2, econometrician: 2, phd: 1,
    'research scientist': 3, 'applied scientist': 2,
  },
  'data-analyst-business': {
    analyst: 1, business: 1, bi: 2, operations: 1, finance: 1, reporting: 1, product: 1,
    'business analyst': 3, 'product analyst': 3, 'business intelligence': 3,
  },
  'data-science-business': {
    scientist: 1, ml: 1, 'machine learning': 2, modeling: 1, modelling: 1,
    'data scientist': 3, 'ml engineer': 2,
  },
  'marketing-research': {
    marketing: 2, campaign: 2, brand: 2, insights: 1, consumer: 1, advertising: 1, growth: 1,
    'market research': 3, 'media analyst': 2,
  },
};

export function normalizeRole(input: string): string {
  return input.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Maps typed text to a track. Returns null when nothing is close. */
export function matchRole(input: string): TrackChoice | null {
  const label = input.trim();
  const norm = normalizeRole(input);
  if (!norm) return null;
  if (EXACT[norm]) return { trackId: EXACT[norm], label, estimate: false };
  if ((TRACK_IDS as readonly string[]).includes(norm.replace(/ /g, '-'))) {
    return { trackId: norm.replace(/ /g, '-'), label, estimate: false };
  }
  const padded = ` ${norm} `;
  let best: string | null = null;
  let bestScore = 0;
  for (const id of TRACK_IDS) {
    let score = 0;
    for (const [kw, w] of Object.entries(KEYWORDS[id])) {
      if (padded.includes(` ${kw} `)) score += w;
    }
    if (score > bestScore) {
      best = id;
      bestScore = score;
    }
  }
  return best ? { trackId: best, label, estimate: true } : null;
}
