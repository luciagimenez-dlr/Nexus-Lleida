import { describe, it, expect } from 'vitest';
import { parseVerdict, chatDelta, chatAllowed, applyChat, CHAT_MAX_DELTA } from './chat.js';
import { createState, endRound } from './state.js';
import { SAT_MAX } from './model.js';
import { model } from './testModel.js';

const v = (scorePlayer, scoreCitizen, change) => ({ scorePlayer, scoreCitizen, verdict: 'ok', change });
const zoneId = model.zones[0].id;

describe('chatDelta', () => {
  it('never exceeds ±CHAT_MAX_DELTA', () => {
    expect(chatDelta(v(10, 0, 1))).toBe(CHAT_MAX_DELTA);
    expect(chatDelta(v(0, 10, -1))).toBe(-CHAT_MAX_DELTA);
    for (let c = -1; c <= 1; c += 0.05) {
      expect(Math.abs(chatDelta(v(c > 0 ? 9 : 1, c > 0 ? 1 : 9, c)))).toBeLessThanOrEqual(CHAT_MAX_DELTA);
    }
  });
  it('clamps out-of-range changes from the AI', () => {
    expect(chatDelta(v(10, 0, 7))).toBe(CHAT_MAX_DELTA);
    expect(chatDelta(v(0, 10, -99))).toBe(-CHAT_MAX_DELTA);
  });
  it('scales linearly and rounds', () => {
    expect(chatDelta(v(8, 3, 0.5))).toBe(20);
    expect(chatDelta(v(2, 7, -0.26))).toBe(-10);
  });
  it('rewards the player whenever the citizen agrees', () => {
    expect(chatDelta(v(3, 8, 1))).toBe(CHAT_MAX_DELTA);
    expect(chatDelta(v(5, 5, 0.8))).toBe(32);
  });
  it('never penalises a player who won on scores', () => {
    expect(chatDelta(v(8, 3, -1))).toBeGreaterThan(0);
  });
  it('gives points from the score gap when the posture does not move', () => {
    expect(chatDelta(v(8, 4, 0))).toBe(8);
    expect(chatDelta(v(4, 8, 0))).toBe(0);
  });
  it('is 0 for missing or invalid input', () => {
    expect(chatDelta(null)).toBe(0);
    expect(chatDelta(v(8, 3, NaN))).toBe(0);
  });
});

describe('chatDelta relevance', () => {
  it('off-topic arguments never earn points, but can still lose them', () => {
    expect(chatDelta({ ...v(9, 2, 1), relevance: 3 })).toBe(0);
    expect(chatDelta({ ...v(1, 9, -1), relevance: 2 })).toBe(-CHAT_MAX_DELTA);
    expect(chatDelta({ ...v(9, 2, 1), relevance: 7 })).toBe(CHAT_MAX_DELTA);
  });
});

describe('parseVerdict', () => {
  it('validates and clamps the judge JSON', () => {
    expect(parseVerdict({ score_jugador: 12, score_ciutada: -1, veredicte: ' Bé ', canvi_postura: 3 }))
      .toEqual({ scorePlayer: 10, scoreCitizen: 0, verdict: 'Bé', change: 1, relevance: null });
    expect(parseVerdict({ score_jugador: 5, score_ciutada: 5, veredicte: 'x', canvi_postura: 0, respon_necessitat: 14 }).relevance).toBe(10);
  });
  it('rejects incomplete answers', () => {
    expect(parseVerdict({ score_jugador: 5, score_ciutada: 5, veredicte: '' , canvi_postura: 0 })).toBeNull();
    expect(parseVerdict({ score_jugador: '5', score_ciutada: 5, veredicte: 'x', canvi_postura: 0 })).toBeNull();
    expect(parseVerdict(null)).toBeNull();
  });
});

describe('applyChat', () => {
  it('moves only that profile, city-wide and in its zone, bounded', () => {
    const s = createState(model, 1);
    const { state, delta } = applyChat(s, model, { pid: 'P3', zoneId, verdict: v(10, 0, 5) });
    expect(delta).toBe(CHAT_MAX_DELTA);
    expect(state.profiles.P3 - s.profiles.P3).toBe(CHAT_MAX_DELTA);
    expect(state.zones[zoneId].sat.P3 - s.zones[zoneId].sat.P3).toBe(CHAT_MAX_DELTA);
    expect(state.profiles.P4).toBe(s.profiles.P4);
    const other = model.zones[1].id;
    expect(state.zones[other]).toBe(s.zones[other]);
  });
  it('clamps satisfaction to the scale', () => {
    const s = createState(model, 1);
    s.profiles.P1 = SAT_MAX - 5;
    const { state } = applyChat(s, model, { pid: 'P1', zoneId, verdict: v(10, 0, 1) });
    expect(state.profiles.P1).toBe(SAT_MAX);
  });
  it('allows a single chat per round', () => {
    const s = createState(model, 1);
    const { state } = applyChat(s, model, { pid: 'P1', zoneId, verdict: v(6, 4, 0.2) });
    expect(chatAllowed(state)).toBe(false);
    expect(() => applyChat(state, model, { pid: 'P2', zoneId, verdict: v(6, 4, 0.2) })).toThrow();
    expect(chatAllowed(endRound(state, model))).toBe(true);
  });
});
