import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { influenceGain, unlockedTiers, currentTier } from './influence.js';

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
