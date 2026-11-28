import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { zoneMoment, FATIGUE_MIN, CRISIS_AMP } from './context.js';
import { computeZoneImpact } from './zones.js';
import { createState, applyDecision } from './state.js';

const mem = (n, sector = 'S1', target = 'Z1') => Array.from({ length: n }, (_, i) => ({ turn: i + 1, sector, target }));

describe('zone moment (plan points 7 and 10)', () => {
  it('is neutral for a fresh zone', () => {
    expect(zoneMoment({ overall: 500, memory: [] }, 'Z1', 'S1').factor).toBe(1);
  });

  it('fatigue grows with same-sector repeats on the same zone, with a floor', () => {
    const f = (n) => zoneMoment({ overall: 500, memory: mem(n) }, 'Z1', 'S1').fatigue;
    expect(f(1)).toBeLessThan(f(0));
    expect(f(2)).toBeLessThan(f(1));
    expect(f(5)).toBe(FATIGUE_MIN);
  });

  it('ignores other sectors and other target zones', () => {
    expect(zoneMoment({ overall: 500, memory: mem(3, 'S2') }, 'Z1', 'S1').repeats).toBe(0);
    expect(zoneMoment({ overall: 500, memory: mem(3, 'S1', 'Z2') }, 'Z1', 'S1').repeats).toBe(0);
  });

  it('a zone in crisis amplifies', () => {
    const m = zoneMoment({ overall: 200, memory: [] }, 'Z1', 'S1');
    expect(m.crisis).toBe(true);
    expect(m.factor).toBe(CRISIS_AMP);
  });

  it('zone exposure multiplies the zone factor', () => {
    const d = { ...model.decisions[0], zoneExposure: { Z2: 0 } };
    const samples = model.profiles.map((p) => ({ pid: p.id, delta: 10 }));
    const r = computeZoneImpact(model, d, samples, 'Z2');
    expect(r.zones.Z2.factor).toBe(0);
    expect(Object.values(r.zones.Z2.deltas).every((x) => x === 0)).toBe(true);
    expect(r.zones.Z1.exposure).toBe(1);
  });

  it('repeating a sector on a zone weakens its zone factor in play', () => {
    const s1 = model.decisions.filter((d) => d.tier === 'C1' && d.sector === model.decisions[0].sector);
    let st = createState(model, 3);
    st = applyDecision(st, model, s1[0].id, 'Z1');
    st = applyDecision(st, model, s1[1].id, 'Z1');
    expect(st.lastResult.zoneImpact.Z1.moment.repeats).toBe(1);
    expect(st.lastResult.zoneImpact.Z1.factor).toBeLessThan(1);
    expect(st.zones.Z1.memory.at(-1).target).toBe('Z1');
  });
});
