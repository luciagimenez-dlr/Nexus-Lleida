import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createRng } from './rng.js';
import { createState } from './state.js';
import { sampleDecision } from './sample.js';
import { citizenOf, fallbackPhrase, turnRng } from './citizens.js';

describe('citizens', () => {
  it('falls back to a generic citizen when the pool has none', () => {
    const c = citizenOf(model, 'Z1', [], 'P1', createRng(2));
    expect(c.pid).toBe('P1');
    expect(c.name).toBeTruthy();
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
