import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createState, applyDecision, MEMORY_SIZE } from './state.js';

const c1 = model.decisions.filter((d) => d.tier === 'C1').map((d) => d.id);

describe('state', () => {
  it('starts at 500 with C1 unlocked', () => {
    const st = createState(model, 42);
    expect(st.profiles.P7).toBe(500);
    expect(st.zones.Z1.overall).toBeCloseTo(500);
    expect(st.unlocked).toEqual(['C1']);
  });

  it('same seed and moves give identical results', () => {
    const run = () => applyDecision(applyDecision(createState(model, 42), model, c1[0], 'Z1'), model, c1[1], 'Z3');
    expect(run()).toEqual(run());
  });

  it('different seeds give different results', () => {
    const a = applyDecision(createState(model, 1), model, c1[0], 'Z1');
    const b = applyDecision(createState(model, 2), model, c1[0], 'Z1');
    expect(a.lastResult.samples).not.toEqual(b.lastResult.samples);
  });

  it('does not mutate previous state', () => {
    const st = createState(model, 42);
    const snap = structuredClone(st);
    applyDecision(st, model, c1[0], 'Z1');
    expect(st).toEqual(snap);
  });

  it('updates profiles, zones, influence and result', () => {
    const st = applyDecision(createState(model, 42), model, c1[0], 'Z2');
    const r = st.lastResult;
    for (const s of r.samples) expect(st.profiles[s.pid]).toBe(500 + s.delta);
    expect(st.turn).toBe(1);
    expect(st.influence).toBe(r.influenceGain);
    expect(r.zoneImpact.Z2.factor).toBe(1);
    expect(st.used).toEqual([c1[0]]);
    expect(typeof r.polarization.polarized).toBe('boolean');
  });

  it('rejects used and locked decisions', () => {
    const st = applyDecision(createState(model, 42), model, c1[0], 'Z1');
    expect(() => applyDecision(st, model, c1[0], 'Z1')).toThrow(/already_used/);
    const g4 = model.decisions.find((d) => d.tier === 'G4').id;
    expect(() => applyDecision(st, model, g4, 'Z1')).toThrow(/tier_locked/);
  });

  it('keeps last 5 decisions in zone memory', () => {
    let st = createState(model, 42);
    for (let i = 0; i < 7; i++) st = applyDecision(st, model, c1[i], 'Z1');
    const mem = st.zones.Z1.memory;
    expect(mem).toHaveLength(MEMORY_SIZE);
    expect(mem.map((m) => m.id)).toEqual(c1.slice(2, 7));
    expect(mem[4].turn).toBe(7);
    expect(Object.keys(mem[0].tags)).toHaveLength(12);
  });

  it('eventually unlocks C2 and clamps satisfaction', () => {
    let st = createState(model, 42);
    for (const id of c1) {
      if (st.unlocked.includes('C2')) break;
      st = applyDecision(st, model, id, 'Z1');
    }
    expect(st.unlocked).toContain('C2');
    for (const v of Object.values(st.zones.Z1.sat)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1000);
    }
  });
});
