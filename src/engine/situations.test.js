import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createState, applyDecision } from './state.js';
import { SITUATIONS } from '../content/situations.js';
import { situationDue, nextSituation, markSituation, SITUATION_EVERY } from './situations.js';

describe('situations content', () => {
  it('uses existing zones and decisions, and every side is affected by some option', () => {
    expect(SITUATIONS.length).toBeGreaterThanOrEqual(2);
    for (const s of SITUATIONS) {
      expect(model.zonesById[s.zoneId]).toBeTruthy();
      expect(s.options.length).toBeGreaterThanOrEqual(2);
      for (const id of s.options) expect(model.decisionsById[id], id).toBeTruthy();
      for (const pid of Object.values(s.sides)) {
        expect(s.options.some((id) => (model.decisionsById[id].exposure?.[pid] ?? 1) > 0), `${s.id} ${pid}`).toBe(true);
      }
      expect(s.lines[0].who).toBe('a');
      expect(s.lines[1].who).toBe('b');
    }
  });
});

describe('situation scheduling', () => {
  it('is due at start, then every SITUATION_EVERY turns, in order and without repeats', () => {
    let st = createState(model, 42);
    expect(situationDue(SITUATIONS, st)).toBe(true);
    const first = nextSituation(SITUATIONS, st);
    expect(first.id).toBe(SITUATIONS[0].id);
    st = applyDecision(st, model, first.options[2], first.zoneId, {}, { situation: true });
    st = markSituation(st, first.id);
    expect(nextSituation(SITUATIONS, st).id).toBe(SITUATIONS[1].id);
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
