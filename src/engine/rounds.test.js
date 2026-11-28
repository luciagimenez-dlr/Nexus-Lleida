import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createState, applyDecision, endRound, checkEnd, actionsLeft, canPlay } from './state.js';
import { GAME_CONFIG } from './config.js';

const c1 = model.decisions.filter((d) => d.tier === 'C1').map((d) => d.id);

describe('rounds and end of game (plan points 10 and 11)', () => {
  it('uses the default config and starts at round 1', () => {
    const st = createState(model, 1);
    expect(st.config).toEqual(GAME_CONFIG);
    expect(st.round).toBe(1);
    expect(actionsLeft(st)).toBe(GAME_CONFIG.actionsPerRound);
    expect(st.end).toBeNull();
  });

  it('auto mode closes the round when its actions run out', () => {
    let st = createState(model, 1, { actionsPerRound: 2 });
    st = applyDecision(st, model, c1[0], 'Z1');
    expect(actionsLeft(st)).toBe(1);
    st = applyDecision(st, model, c1[1], 'Z1');
    expect(st.round).toBe(2);
    expect(st.roundsDone).toBe(1);
    expect(actionsLeft(st)).toBe(2);
  });

  it('manual mode rejects decisions past the limit until endRound', () => {
    let st = createState(model, 1, { actionsPerRound: 1, autoEndRound: false });
    st = applyDecision(st, model, c1[0], 'Z1');
    expect(canPlay(st, model.decisionsById[c1[1]]).reason).toBe('round_limit');
    expect(() => applyDecision(st, model, c1[1], 'Z1')).toThrow(/round_limit/);
    st = endRound(st, model);
    expect(() => applyDecision(st, model, c1[1], 'Z1')).not.toThrow();
  });

  it('ends after N rounds and blocks further play', () => {
    let st = createState(model, 1, { actionsPerRound: 1, maxRounds: 2 });
    st = applyDecision(st, model, c1[0], 'Z1');
    expect(st.end).toBeNull();
    st = applyDecision(st, model, c1[1], 'Z1');
    expect(st.end).toMatchObject({ result: 'end', reason: 'rounds' });
    expect(() => applyDecision(st, model, c1[2], 'Z1')).toThrow(/game_over/);
  });

  it('reaching the win tier wins, optionally gated by city overall', () => {
    const st = { ...createState(model, 1), unlocked: ['C1', 'C2', 'G3', 'G4'] };
    expect(checkEnd(st, model)).toMatchObject({ result: 'win', reason: 'tier' });
    expect(checkEnd({ ...st, config: { ...st.config, winCityAbove: 650 } }, model)).toBeNull();
    expect(checkEnd({ ...st, config: { ...st.config, winTier: null } }, model)).toBeNull();
  });

  it('optional defeat when the city drops below a threshold', () => {
    const st = createState(model, 1, { loseCityBelow: 600 });
    expect(checkEnd(st, model)).toMatchObject({ result: 'lose', reason: 'city' });
  });
});
