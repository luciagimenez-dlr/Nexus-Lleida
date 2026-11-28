import { describe, it, expect } from 'vitest';
import { polarization } from './polarization.js';

const s = (deltas) => deltas.map((delta, i) => ({ pid: `P${i + 1}`, delta }));

describe('polarization (rule 5)', () => {
  it('triggers at range >= 110', () => {
    expect(polarization(s([55, -55, 0])).polarized).toBe(true);
    expect(polarization(s([54, -55, 0])).polarized).toBe(false);
  });
  it('reports extreme profiles', () => {
    const r = polarization(s([0, 80, -40, 10]));
    expect(r).toEqual({ polarized: true, range: 120, maxProfile: 'P2', minProfile: 'P3' });
  });
});
