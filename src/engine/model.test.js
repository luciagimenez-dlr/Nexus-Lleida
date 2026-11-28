import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { buildModel } from './model.js';

describe('model', () => {
  it('loads real data', () => {
    expect(model.decisions).toHaveLength(150);
    expect(model.profiles.map((p) => p.id)).toEqual(
      ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10', 'P11', 'P12']);
    expect(model.zones).toHaveLength(8);
    expect(model.tierOrder).toEqual(['C1', 'C2', 'G3', 'G4']);
  });
  it('curve branch probabilities sum to 1', () => {
    for (const branches of Object.values(model.curves)) {
      expect(branches.reduce((a, b) => a + b.prob, 0)).toBeCloseTo(1, 6);
    }
  });
  it('zone shares sum to ~1', () => {
    expect(model.zones.reduce((a, z) => a + z.share, 0)).toBeCloseTo(1, 2);
  });
  it('rejects malformed curves', () => {
    const sim = {
      tiers: { C1: { unlock: 0, S: 25, inf_mult: 1 } },
      curves: { 0: [[1, 0, 0, 'neutre']] },
      profiles: [['P1', '', '', '', '', '', 1]],
      sectors: {},
      decisions: [['X', 'C1', 'S1', 't', '000']],
    };
    expect(() => buildModel(sim, { zones: [] })).toThrow(/12 codes/);
  });
});
