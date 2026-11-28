import { describe, it, expect } from 'vitest';
import { debateDeltas, applyDebateChoice, DEBATE_EFFECT } from './debate.js';
import { createState, applyDecision } from './state.js';
import { polarization } from './polarization.js';
import { PROFILE_IDS } from './model.js';
import { model } from './testModel.js';

const samples = PROFILE_IDS.map((pid, i) => ({ pid, delta: [80, -40, 20, -10, 0][i] ?? 0 }));
const result = { samples, polarization: polarization(samples) }; // A = P1, B = P2

describe('debateDeltas', () => {
  it('siding with A rewards A and its allies, punishes B and its allies', () => {
    const d = debateDeltas(result, 'a');
    expect(d.P1).toBe(DEBATE_EFFECT.side.winner);
    expect(d.P2).toBe(DEBATE_EFFECT.side.loser);
    expect(d.P3).toBe(DEBATE_EFFECT.side.winnerAllies);
    expect(d.P4).toBe(DEBATE_EFFECT.side.loserAllies);
    expect(d.P5).toBe(0);
  });
  it('siding with B mirrors the effect', () => {
    const d = debateDeltas(result, 'b');
    expect(d.P2).toBe(DEBATE_EFFECT.side.winner);
    expect(d.P1).toBe(DEBATE_EFFECT.side.loser);
    expect(d.P4).toBe(DEBATE_EFFECT.side.winnerAllies);
  });
  it('mediation helps both extremes a little and costs the rest', () => {
    const d = debateDeltas(result, 'mediate');
    expect(d.P1).toBe(DEBATE_EFFECT.mediate.a);
    expect(d.P2).toBe(DEBATE_EFFECT.mediate.b);
    expect(d.P7).toBe(DEBATE_EFFECT.mediate.others);
  });
  it('rejects unknown choices', () => {
    expect(() => debateDeltas(result, 'x')).toThrow();
  });
});

describe('applyDebateChoice', () => {
  const polarizedState = () => {
    const s0 = createState(model, 42);
    for (const d of model.decisions.filter((x) => s0.unlocked.includes(x.tier))) {
      const s1 = applyDecision(s0, model, d.id, 'Z1');
      if (s1.lastResult.polarization.polarized) return s1;
    }
    // Force polarization on a regular turn if no decision polarizes with this seed.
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
  it('refuses when the turn is not polarized', () => {
    const s = createState(model, 1);
    expect(() => applyDebateChoice(s, model, 'a')).toThrow();
  });
});
