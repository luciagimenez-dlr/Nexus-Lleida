import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createState, applyDecision } from './state.js';
import { PROFILE_IDS } from './model.js';
import { INDICATORS, indicatorValues, indicatorDeltas, convivencia } from './indicators.js';

describe('indicators', () => {
  it('only weight known groups', () => {
    for (const i of INDICATORS) for (const p of Object.keys(i.weights)) expect(PROFILE_IDS).toContain(p);
  });
  it('start at 500 and follow the weighted groups', () => {
    const st = createState(model, 1);
    expect(indicatorValues(st.profiles).filter((v) => v.id !== 'convivencia').every((v) => v.value === 500)).toBe(true);
    const night = indicatorValues({ ...st.profiles, P3: 800 }).find((v) => v.id === 'nit');
    expect(night.value).toBe(Math.round((3 * 800 + 3 * 500) / 6));
  });
  it('a decision delta matches the weighted group deltas', () => {
    const d = model.decisions.find((x) => x.tier === 'C1');
    const entry = applyDecision(createState(model, 3), model, d.id, 'Z1').log[0];
    const rest = indicatorDeltas(entry).find((v) => v.id === 'descans');
    const by = Object.fromEntries(entry.samples.map((s) => [s.pid, s.delta]));
    expect(rest.delta).toBe(Math.round((2 * by.P1 + 2 * by.P6 + by.P10) / 5));
  });
  it('convivència is highest when every group is equally satisfied, whatever the level', () => {
    const st = createState(model, 1);
    expect(convivencia(st.profiles)).toBe(1000);
    const low = Object.fromEntries(PROFILE_IDS.map((p) => [p, 200]));
    expect(convivencia(low)).toBe(1000);
    const split = Object.fromEntries(PROFILE_IDS.map((p, i) => [p, i % 2 ? 800 : 200]));
    expect(convivencia(split)).toBe(1000 - 2 * 300);
  });
  it('a decision logs its change of convivència', () => {
    const d = model.decisions.find((x) => x.tier === 'C1');
    const st = createState(model, 3);
    const next = applyDecision(st, model, d.id, 'Z1');
    expect(next.log[0].convivencia).toBe(convivencia(next.profiles) - convivencia(st.profiles));
    expect(indicatorDeltas(next.log[0])[0].id).toBe('convivencia');
  });
});
