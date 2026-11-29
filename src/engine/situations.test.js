import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createState, applyDecision } from './state.js';
import { SITUATIONS } from '../content/situations.js';
import { situationDue, nextSituation, markSituation, situationOptions, SITUATION_EVERY } from './situations.js';

describe('situations content', () => {
  it('uses existing zones and decisions, and every side is affected by some option of each role', () => {
    expect(SITUATIONS.length).toBeGreaterThanOrEqual(10);
    for (const s of SITUATIONS) {
      expect(model.zonesById[s.zoneId]).toBeTruthy();
      for (const role of ['vei', 'govern']) {
        const opts = s.options[role];
        expect(opts.length, `${s.id} ${role}`).toBeGreaterThanOrEqual(2);
        for (const { id } of opts) expect(model.decisionsById[id], id).toBeTruthy();
        for (const pid of Object.values(s.sides)) {
          expect(opts.some(({ id }) => (model.decisionsById[id].exposure?.[pid] ?? 1) > 0), `${s.id} ${role} ${pid}`).toBe(true);
        }
      }
      expect(s.lines[0].who).toBe('a');
      expect(s.lines[1].who).toBe('b');
    }
  });
});

describe('situation options by role', () => {
  it('a neighbour gets civic options, the government gets the measures', () => {
    const s = SITUATIONS[0];
    const st = createState(model, 42);
    const vei = situationOptions(model, st, s);
    expect(vei.every((o) => o.role === 'vei')).toBe(true);
    expect(vei[0].label).toBe(s.options.vei[0].txt);
    const gov = situationOptions(model, { ...st, tier: 'G3' }, s);
    expect(gov.every((o) => o.role === 'govern')).toBe(true);
    expect(gov[0].label).toBe(model.decisionsById[s.options.govern[0].id].title);
  });
});

describe('situation scheduling', () => {
  it('is due at start, then every SITUATION_EVERY turns, random and without repeats', () => {
    let st = createState(model, 42);
    expect(situationDue(SITUATIONS, st)).toBe(true);
    const first = nextSituation(SITUATIONS, st);
    expect(nextSituation(SITUATIONS, st)).toBe(first);
    st = applyDecision(st, model, first.options.vei[2].id, first.zoneId, {}, { situation: true });
    st = markSituation(st, first.id);
    expect(nextSituation(SITUATIONS, st).id).not.toBe(first.id);
    expect(situationDue(SITUATIONS, st)).toBe(false);
    st = { ...st, turn: st.turn + SITUATION_EVERY };
    expect(situationDue(SITUATIONS, st)).toBe(true);
  });

  it('stops when all are done', () => {
    let st = createState(model, 1);
    for (const s of SITUATIONS) st = markSituation(st, s.id);
    expect(nextSituation(SITUATIONS, st)).toBeNull();
    expect(situationDue(SITUATIONS, { ...st, turn: 99 })).toBe(false);
  });
});
