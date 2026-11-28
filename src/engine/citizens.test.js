import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createRng } from './rng.js';
import { createState } from './state.js';
import { sampleDecision } from './sample.js';
import { drawCitizens, mostAffected, expectedImpact, fallbackPhrase, turnRng } from './citizens.js';
import pool from '../mocks/citizens_pool.json';

describe('citizens', () => {
  it('draws 3 citizens of distinct profiles present in the zone', () => {
    const rng = createRng(1);
    for (const z of model.zones) {
      const cs = drawCitizens(model, z.id, pool, rng, 3);
      expect(cs).toHaveLength(3);
      expect(new Set(cs.map((c) => c.pid)).size).toBe(3);
      for (const c of cs) expect(z.profileShare[c.pid]).toBeGreaterThan(0);
    }
  });

  it('draw frequency follows zone share', () => {
    const z = model.zones[0];
    const rng = createRng(5);
    const counts = {};
    const N = 5000;
    for (let i = 0; i < N; i++) {
      const [c] = drawCitizens(model, z.id, pool, rng, 1);
      counts[c.pid] = (counts[c.pid] ?? 0) + 1;
    }
    const total = Object.values(z.profileShare).reduce((a, b) => a + b, 0);
    for (const [pid, share] of Object.entries(z.profileShare)) {
      expect((counts[pid] ?? 0) / N, pid).toBeCloseTo(share / total, 1);
    }
  });

  it('falls back to a generic citizen when the pool has none', () => {
    const [c] = drawCitizens(model, 'Z1', [], createRng(2), 1);
    expect(c.pid).toMatch(/^P\d+$/);
    expect(c.name).toBeTruthy();
  });

  it('mostAffected returns the k highest expected impacts', () => {
    const d = model.decisions[0];
    const cs = drawCitizens(model, 'Z2', pool, createRng(3), 3);
    const top = mostAffected(model, d, cs, 2);
    expect(top).toHaveLength(2);
    const rest = cs.find((c) => !top.includes(c));
    for (const t of top) expect(expectedImpact(model, d, t.pid)).toBeGreaterThanOrEqual(expectedImpact(model, d, rest.pid));
  });

  it('turnRng is deterministic and per turn', () => {
    const s = createState(model, 42);
    expect(turnRng(s, 'Z1').next()).toBe(turnRng(s, 'Z1').next());
    expect(turnRng(s, 'Z1').next()).not.toBe(turnRng({ ...s, turn: 1 }, 'Z1').next());
  });

  it('fallbackPhrase interpolates and falls back to default', () => {
    const ph = { positiu: ['A {landmark}!'], default: ['def'] };
    expect(fallbackPhrase(ph, 'positiu', { landmark: 'la Seu' }, createRng(1))).toBe('A la Seu!');
    expect(fallbackPhrase(ph, 'unknown', {}, createRng(1))).toBe('def');
  });
});

describe('branch overrides', () => {
  it('forces the branch, samples m in its range and keeps RNG in sync', () => {
    const d = model.decisions[0];
    const pid = model.profiles[0].id;
    const r1 = createRng(7);
    const r2 = createRng(7);
    sampleDecision(model, d, r1);
    for (const b of [0, 1, 2]) {
      const rng = createRng(7);
      const s = sampleDecision(model, d, rng, { [pid]: b })[0];
      const br = model.curves[d.curve[0]][b];
      expect(s.branch).toBe(b);
      expect(s.tag).toBe(br.tag);
      expect(s.ai).toBe(true);
      expect(s.m).toBeGreaterThanOrEqual(br.min);
      expect(s.m).toBeLessThanOrEqual(br.max);
      expect(rng.getState()).toBe(r1.getState());
    }
    expect(r2).toBeTruthy();
  });
});
