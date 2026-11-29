import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createState, applyDecision } from './state.js';
import { PROFILE_IDS } from './model.js';
import { INDICATORS, indicatorValues, indicatorDeltas } from './indicators.js';

describe('indicators', () => {
  it('only weight known groups', () => {
    for (const i of INDICATORS) for (const p of Object.keys(i.weights)) expect(PROFILE_IDS).toContain(p);
  });
  it('start at 500 and follow the weighted groups', () => {
    const st = createState(model, 1);
    expect(indicatorValues(st.profiles).every((v) => v.value === 500)).toBe(true);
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
});
