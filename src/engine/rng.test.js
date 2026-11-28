import { describe, it, expect } from 'vitest';
import { createRng } from './rng.js';

describe('rng', () => {
  it('same seed gives same sequence', () => {
    const a = createRng(42), b = createRng(42);
    for (let i = 0; i < 100; i++) expect(a.next()).toBe(b.next());
  });
  it('different seeds diverge', () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });
  it('resumes from stored state', () => {
    const a = createRng(7);
    a.next(); a.next();
    const b = createRng(a.getState());
    expect(b.next()).toBe(a.next());
  });
  it('values are in [0,1) and uniform respects bounds', () => {
    const r = createRng(3);
    for (let i = 0; i < 1000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
      const u = r.uniform(-0.5, 0.2);
      expect(u).toBeGreaterThanOrEqual(-0.5);
      expect(u).toBeLessThanOrEqual(0.2);
    }
  });
});
