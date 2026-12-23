import { describe, expect, it } from 'vitest';
import topics from '../topics.json';
import { QUESTIONS } from './index';
import { SKILL_MAP, dimensionsFor } from '../../lib/skills';

describe('question bank', () => {
  it('has unique ids', () => {
    const ids = QUESTIONS.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('every question has visible and hidden tests with the right inputs', () => {
    for (const q of QUESTIONS) {
      expect(q.tests.some((t) => !t.hidden), `${q.id} visible`).toBe(true);
      expect(q.tests.some((t) => t.hidden), `${q.id} hidden`).toBe(true);
      for (const t of q.tests) {
        if (q.area === 'sql') expect(t.setup?.length, `${q.id}/${t.name} setup`).toBeGreaterThan(0);
        else expect(t.input, `${q.id}/${t.name} input`).toBeTruthy();
      }
      if (q.area === 'python') {
        expect(q.fn).toBeTruthy();
        expect(q.reference).toContain(`def ${q.fn}(`);
        expect(q.starter).toContain(`def ${q.fn}(`);
      }
    }
  });

  it('covers easy, medium and hard for SQL and Python', () => {
    for (const area of ['sql', 'python'] as const) {
      for (const d of ['easy', 'medium', 'hard'] as const) {
        expect(QUESTIONS.some((q) => q.area === area && q.difficulty === d), `${area}/${d}`).toBe(true);
      }
    }
  });
});

describe('skill map', () => {
  it('only references dimensions that exist in the rubric', () => {
    for (const [trackId, m] of Object.entries(SKILL_MAP)) {
      const track = topics.tracks.find((t) => t.id === trackId);
      expect(track, trackId).toBeDefined();
      const dims = new Set(track!.dimensions.map((d) => d.id));
      for (const id of [...m.sql, ...m.python, ...m.stats, ...m.abuse]) {
        expect(dims.has(id), `${trackId}:${id}`).toBe(true);
      }
    }
  });

  it('maps every question to at least one dimension on every track', () => {
    for (const t of topics.tracks) {
      for (const q of QUESTIONS) expect(dimensionsFor(t.id, q).length).toBeGreaterThan(0);
    }
  });
});
