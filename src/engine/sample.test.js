import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createRng } from './rng.js';
import { pickBranch, sampleDecision } from './sample.js';

describe('sampling (rule 2)', () => {
  it('pickBranch uses cumulative probability', () => {
    const br = model.curves.A; // 0.65 / 0.25 / 0.10
    expect(pickBranch(br, 0).tag).toBe('molt_molest');
    expect(pickBranch(br, 0.649).tag).toBe('molt_molest');
    expect(pickBranch(br, 0.65).tag).toBe('una_mica_molest');
    expect(pickBranch(br, 0.95).tag).toBe('sorpresa_positiva');
    expect(pickBranch(br, 0.99999).tag).toBe('sorpresa_positiva');
  });

  it('branch frequencies match probabilities', () => {
    const rng = createRng(123);
    const N = 20000;
    for (const [code, branches] of Object.entries(model.curves)) {
      const counts = Object.fromEntries(branches.map((b) => [b.tag, 0]));
      for (let i = 0; i < N; i++) counts[pickBranch(branches, rng.next()).tag]++;
      for (const b of branches) expect(counts[b.tag] / N, code).toBeCloseTo(b.prob, 1);
    }
  });

  it('deltas stay within ±S and follow branch sign', () => {
    const rng = createRng(9);
    for (const d of model.decisions) {
      const S = model.tiers[d.tier].S;
      const samples = sampleDecision(model, d, rng);
      expect(samples).toHaveLength(12);
      for (const s of samples) {
        expect(Math.abs(s.delta)).toBeLessThanOrEqual(S);
        const b = model.curves[s.code].find((x) => x.tag === s.tag);
        expect(s.m).toBeGreaterThanOrEqual(b.min);
        expect(s.m).toBeLessThanOrEqual(b.max);
      }
    }
  });

  it('clamps when vol pushes beyond S', () => {
    const d = { id: 'T', tier: 'C1', sector: 'S1', curve: 'FFFFFFFFFFFF' };
    const fixed = { next: () => 0.99, uniform: (a, b) => b };
    for (const s of sampleDecision(model, d, fixed)) expect(s.delta).toBe(25);
  });

  it('is reproducible with the same seed', () => {
    const d = model.decisionsById['S1.01'];
    expect(sampleDecision(model, d, createRng(42))).toEqual(sampleDecision(model, d, createRng(42)));
  });
});
