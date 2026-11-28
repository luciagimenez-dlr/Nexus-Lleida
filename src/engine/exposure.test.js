import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createRng } from './rng.js';
import { sampleDecision, paramRatio, shiftBranches, PARAM_RATIO_MAX } from './sample.js';
import { buildModel } from './model.js';

const fixed = { next: () => 0.99, uniform: (a, b) => b };
const base = { id: 'T', tier: 'C1', sector: 'S1', curve: 'FFFFFFFFFFFF' };

describe('exposure (plan point 3)', () => {
  it('loads object decisions with exposure, missing profiles at 0', () => {
    const d = model.decisionsById['S1.01'];
    expect(d.curve).toHaveLength(12);
    expect(d.kind).toBe('debat');
    expect(d.exposure.P9).toBe(1);
    expect(d.exposure.P2).toBe(0);
  });

  it('still loads legacy array decisions with full exposure', () => {
    const sim = { tiers: model.tiers, curves: { F: [[1, 1, 1, 'x']] }, profiles: model.profiles.map((p) => [p.id, '', '', '', '', '', 1]), sectors: {}, decisions: [['L1', 'C1', 'S1', 't', 'FFFFFFFFFFFF']] };
    const m = buildModel(sim, { zones: [] });
    expect(m.decisions[0].exposure).toBeNull();
  });

  it('unexposed profiles do not react, exposure scales the delta', () => {
    const d = { ...base, exposure: { P1: 1, P2: 0.5 } };
    const s = sampleDecision(model, d, fixed);
    const full = sampleDecision(model, base, fixed);
    expect(s[0].delta).toBe(full[0].delta);
    expect(s[1].delta).toBe(Math.round(full[1].m * 25 * model.profiles[1].vol * 0.5));
    for (const x of s.slice(2)) {
      expect(x.delta).toBe(0);
      expect(x.affected).toBe(false);
    }
  });

  it('exposure keeps the RNG sequence unchanged', () => {
    const d = model.decisionsById['S1.01'];
    const a = sampleDecision(model, d, createRng(5));
    const b = sampleDecision(model, { ...d, exposure: null }, createRng(5));
    expect(a.map((x) => x.tag)).toEqual(b.map((x) => x.tag));
  });
});

describe('param scaling (plan point 9)', () => {
  const d = model.decisions.find((x) => x.param);

  it('ratio is value/default, clamped to param range and max', () => {
    expect(paramRatio(base)).toBe(1);
    expect(paramRatio(d)).toBe(1);
    expect(paramRatio(d, d.param.default * 1.5)).toBeCloseTo(Math.min(1.5, d.param.max / d.param.default));
    expect(paramRatio(d, 1e9)).toBeLessThanOrEqual(PARAM_RATIO_MAX);
    expect(paramRatio(d, -1e9)).toBeCloseTo(d.param.min / d.param.default);
  });

  it('shifting branches keeps total probability', () => {
    for (const br of Object.values(model.curves)) {
      for (const r of [0, 0.5, 1.5, 2]) {
        const sum = shiftBranches(br, r).reduce((a, b) => a + b.prob, 0);
        expect(sum).toBeCloseTo(br.reduce((a, b) => a + b.prob, 0), 10);
      }
    }
  });

  it('higher param moves mass to the extremes, lower to the middle', () => {
    const br = model.curves.A;
    expect(shiftBranches(br, 2)[1].prob).toBeLessThan(br[1].prob);
    expect(shiftBranches(br, 0.5)[1].prob).toBeGreaterThan(br[1].prob);
    expect(shiftBranches(br, 1)).toBe(br);
  });

  it('S scales with the param and the clamp follows', () => {
    const p = { ...base, param: { min: 1, max: 10, step: 1, default: 2 } };
    const lo = sampleDecision(model, p, fixed, {}, { paramValue: 1 });
    const hi = sampleDecision(model, p, fixed, {}, { paramValue: 4 });
    for (const s of lo) expect(Math.abs(s.delta)).toBeLessThanOrEqual(13);
    for (const s of hi) expect(Math.abs(s.delta)).toBeLessThanOrEqual(50);
    expect(Math.max(...hi.map((s) => s.delta))).toBeGreaterThan(25);
  });
});
