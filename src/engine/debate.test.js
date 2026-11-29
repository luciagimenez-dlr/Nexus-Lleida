import { describe, it, expect } from 'vitest';
import { debateDeltas, applyDebateChoice, debateDue, debateSides, boundDelta, DEBATE_CAP, debateChoices } from './debate.js';
import { createState, applyDecision } from './state.js';
import { polarization } from './polarization.js';
import { PROFILE_IDS } from './model.js';
import { model } from './testModel.js';

const make = (ds) => {
  const samples = PROFILE_IDS.map((pid, i) => ({ pid, delta: ds[i] ?? 0 }));
  return { samples, polarization: polarization(samples) };
};
const result = make([80, -40, 20, -10, 0]); // A = P1, B = P2, no third voice (20 < 0.3·120)
const withThird = make([80, -60, 50, -10]); // C = P3

describe('debateSides', () => {
  it('picks the two extremes', () => {
    expect(debateSides(result)).toEqual({ a: 'P1', b: 'P2' });
  });
  it('adds a third voice when it is extreme enough', () => {
    expect(debateSides(withThird)).toEqual({ a: 'P1', b: 'P2', c: 'P3' });
  });
});

describe('debateDeltas', () => {
  it('siding with A rewards A and its allies, punishes B and its allies', () => {
    const d = debateDeltas(result, 'a');
    expect(d.P1).toBeGreaterThan(0);
    expect(d.P2).toBeLessThan(0);
    expect(d.P3).toBeGreaterThan(0);
    expect(d.P4).toBeLessThan(0);
    expect(d.P5).toBe(0);
  });
  it('siding with B mirrors the effect', () => {
    const d = debateDeltas(result, 'b');
    expect(d.P2).toBeGreaterThan(0);
    expect(d.P1).toBeLessThan(0);
    expect(d.P4).toBeGreaterThan(0);
  });
  it('backing the third voice rewards it and punishes the opposite side', () => {
    const d = debateDeltas(withThird, 'c');
    expect(d.P3).toBeGreaterThan(0);
    expect(d.P2).toBeLessThan(0);
    expect(d.P1).toBeGreaterThan(0);
  });
  it('offers the third voice only when it speaks', () => {
    expect(debateChoices(result)).not.toContain('c');
    expect(debateChoices(withThird)).toContain('c');
    expect(() => debateDeltas(result, 'c')).toThrow();
  });
  it('mediation helps every speaker a little and costs the rest', () => {
    const d = debateDeltas(withThird, 'mediate');
    expect(d.P1).toBeGreaterThan(0);
    expect(d.P2).toBeGreaterThan(0);
    expect(d.P3).toBeGreaterThan(0);
    expect(d.P4).toBeLessThanOrEqual(0);
  });
  it('never exceeds 30% of the original decision delta', () => {
    for (const r of [result, withThird, make([25, -97, 33, -7, 1, 3])]) {
      for (const c of debateChoices(r)) {
        const d = debateDeltas(r, c);
        for (const s of r.samples) expect(Math.abs(d[s.pid])).toBeLessThanOrEqual(Math.abs(s.delta) * DEBATE_CAP);
      }
    }
  });
  it('boundDelta clamps to the cap', () => {
    expect(boundDelta(50, -100)).toBe(30);
    expect(boundDelta(-8, 25)).toBe(-7);
    expect(boundDelta(5, 0)).toBe(0);
  });
  it('rejects unknown choices', () => {
    expect(() => debateDeltas(result, 'x')).toThrow();
  });
});

describe('debateDue', () => {
  const s1 = applyDecision(createState(model, 42), model, model.decisions[0].id, 'Z1');
  const calm = { ...s1, lastResult: { ...s1.lastResult, polarization: { ...s1.lastResult.polarization, polarized: false, range: 30 } } };
  it('fires on polarization', () => {
    expect(debateDue({ ...calm, lastResult: { ...calm.lastResult, polarization: { ...calm.lastResult.polarization, polarized: true } } })).toBe(true);
  });
  it('does not fire on a calm turn by default', () => {
    expect(debateDue(calm)).toBe(false);
  });
  it('optionally fires every N turns', () => {
    expect(debateDue({ ...calm, turn: 4, config: { ...calm.config, debateEveryNTurns: 4 } })).toBe(true);
    expect(debateDue({ ...calm, turn: 5, config: { ...calm.config, debateEveryNTurns: 4 } })).toBe(false);
  });
});

describe('applyDebateChoice', () => {
  const polarizedState = () => {
    const s0 = createState(model, 42);
    for (const d of model.decisions.filter((x) => s0.unlocked.includes(x.tier))) {
      const s1 = applyDecision(s0, model, d.id, 'Z1');
      if (s1.lastResult.polarization.polarized) return s1;
    }
    const s1 = applyDecision(s0, model, model.decisions[0].id, 'Z1');
    return { ...s1, lastResult: { ...s1.lastResult, polarization: { ...s1.lastResult.polarization, polarized: true } } };
  };

  it('applies deltas to profiles and to the played zone only, once', () => {
    const s = polarizedState();
    const { maxProfile: a } = s.lastResult.polarization;
    const n = applyDebateChoice(s, model, 'a');
    expect(n.profiles[a]).toBeGreaterThanOrEqual(s.profiles[a]);
    expect(n.zones.Z1.sat[a]).toBeGreaterThanOrEqual(s.zones.Z1.sat[a]);
    expect(n.zones.Z2).toBe(s.zones.Z2);
    expect(n.lastResult.debate.choice).toBe('a');
    expect(() => applyDebateChoice(n, model, 'b')).toThrow();
  });
  it('refuses when no debate is due', () => {
    const s = createState(model, 1);
    expect(() => applyDebateChoice(s, model, 'a')).toThrow();
  });
});
