import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { influenceGain, unlockedTiers, currentTier, explainInfluence, influenceRule, parseInfluenceRule } from './influence.js';
import { createState, applyDecision } from './state.js';

describe('influence (rule 4)', () => {
  it('gain = round(mean |delta| × inf_mult)', () => {
    const deltas = [10, -10, 20, -20, 0, 0, 5, -5, 15, -15, 25, -25]; // mean |d| = 12.5
    expect(influenceGain(model, 'C1', deltas)).toBe(Math.round(12.5 * 1.4));
    expect(influenceGain(model, 'G4', deltas)).toBe(35);
  });
  it('unlocks tiers at exact thresholds', () => {
    expect(unlockedTiers(model, 0)).toEqual(['C1']);
    expect(unlockedTiers(model, 249)).toEqual(['C1']);
    expect(unlockedTiers(model, 250)).toEqual(['C1', 'C2']);
    expect(unlockedTiers(model, 749)).toEqual(['C1', 'C2']);
    expect(unlockedTiers(model, 750)).toEqual(['C1', 'C2', 'G3']);
    expect(currentTier(model, 1499)).toBe('G3');
    expect(currentTier(model, 1500)).toBe('G4');
  });
});

describe('influence explanation (plan point 13)', () => {
  it('quotes rule 4 from meta.ai_engine_rules and matches tier data', () => {
    const rule = influenceRule(model);
    expect(rule).toMatch(/Influence/);
    const parsed = parseInfluenceRule(rule);
    expect(parsed.divisor).toBe(12);
    expect(parsed.unlocks).toEqual({ C2: 250, G3: 750, G4: 1500 });
  });

  it('breaks down the gain consistently with influenceGain', () => {
    const deltas = [10, -20, 5, 0, 0, 0, 0, 0, 0, 0, 0, -5];
    const e = explainInfluence(model, 'C1', deltas, 248);
    expect(e.sumAbs).toBe(40);
    expect(e.gain).toBe(influenceGain(model, 'C1', deltas));
    expect(e.formula).toBe(`round(40 / 12 × 1.4) = ${e.gain}`);
    expect(e.after).toBe(248 + e.gain);
    expect(e.unlocked).toEqual(['C2']);
    expect(e.next).toEqual({ tier: 'G3', at: 750, missing: 750 - e.after });
    expect(e.ruleMatchesData).toBe(true);
    expect(e.text).toMatch(/Influència/);
  });

  it('is stored on the last result after a decision', () => {
    let st = createState(model, 4);
    st = applyDecision(st, model, model.decisions[0].id, 'Z1');
    expect(st.lastResult.influence.gain).toBe(st.lastResult.influenceGain);
  });
});
