import { describe, it, expect } from 'vitest';
import { offerDecisions } from './offer.js';

const decisions = [
  ...Array.from({ length: 6 }, (_, i) => ({ id: `c${i}`, tier: 'C1' })),
  ...Array.from({ length: 6 }, (_, i) => ({ id: `g${i}`, tier: 'G3' })),
];
const model = { decisions };
const base = { seed: 42, turn: 0, used: [], tier: 'C1' };

describe('offerDecisions', () => {
  it('offers 3 distinct decisions of the current tier', () => {
    const o = offerDecisions(model, base);
    expect(o).toHaveLength(3);
    expect(new Set(o.map((d) => d.id)).size).toBe(3);
    expect(o.every((d) => d.tier === 'C1')).toBe(true);
  });

  it('keeps one civic C1 decision at higher tiers', () => {
    const o = offerDecisions(model, { ...base, tier: 'G3' });
    expect(o.filter((d) => d.tier === 'C1')).toHaveLength(1);
    expect(o.filter((d) => d.tier === 'G3')).toHaveLength(2);
  });

  it('is deterministic and skips used decisions', () => {
    const s = { ...base, used: ['c0', 'c1', 'c2'] };
    expect(offerDecisions(model, s)).toEqual(offerDecisions(model, s));
    expect(offerDecisions(model, s).some((d) => s.used.includes(d.id))).toBe(false);
  });

  it('changes with the turn', () => {
    const ids = (t) => offerDecisions(model, { ...base, turn: t }).map((d) => d.id).join();
    expect(new Set([0, 1, 2, 3, 4].map(ids)).size).toBeGreaterThan(1);
  });
});
