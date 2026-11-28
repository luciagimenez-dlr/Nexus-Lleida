import { describe, it, expect } from 'vitest';
import { model } from '../engine/testModel.js';
import { createState, applyDecision } from '../engine/state.js';
import { ADJUST_CAP } from '../engine/opinion.js';
import { parseOpinion, runOpinionRound, cityTalk } from './opinion.js';

const c1 = model.decisions.filter((d) => d.tier === 'C1').map((d) => d.id);
const played = () => applyDecision(applyDecision(createState(model, 7), model, c1[0], 'Z1'), model, c1[1], 'Z2');

describe('parseOpinion', () => {
  it('keeps max 2 valid voices for pending turns only', () => {
    const r = parseOpinion({ o: [
      { t: 1, v: [{ pid: 'P1', b: 0, txt: 'a' }, { pid: 'P13', b: 0, txt: 'x' }, { pid: 'P2', b: 2, txt: 'b' }, { pid: 'P3', b: 1, txt: 'c' }] },
      { t: 9, v: [{ pid: 'P1', b: 0, txt: 'a' }] },
    ] }, [{ turn: 1 }]);
    expect(r).toEqual({ 1: [{ pid: 'P1', b: 0, txt: 'a' }, { pid: 'P2', b: 2, txt: 'b' }] });
  });
});

describe('runOpinionRound', () => {
  it('makes one call for all pending decisions and caps adjustments', async () => {
    let calls = 0;
    const post = async (url, body) => {
      calls++;
      expect(url).toBe('/api/opinion');
      return { o: body.pendents.map((p) => ({ t: p.t, v: [{ pid: p.afectats[0].pid, b: 2, txt: 'ho he repensat' }] })) };
    };
    let st = played();
    for (let i = 0; i < 3; i++) {
      st = applyDecision(st, model, c1[2 + i], 'Z3');
      st = (await runOpinionRound({ model, state: st, post })).state;
    }
    expect(calls).toBe(3);
    for (const e of st.log) {
      for (const s of e.samples) expect(Math.abs(e.adjust[s.pid])).toBeLessThanOrEqual(Math.abs(s.delta) * ADJUST_CAP);
    }
    expect(st.log[0].rounds).toBe(3);
  });

  it('offline adds nothing', async () => {
    const r = await runOpinionRound({ model, state: played(), offline: true });
    expect(r.added).toBe(0);
  });
});

describe('cityTalk', () => {
  it('caches AI text until new feedback', async () => {
    let calls = 0;
    const post = async () => { calls++; return { c: ['u', 'd', 't'] }; };
    const st = played();
    const entry = { ...st.log[0], turn: 101 };
    await cityTalk({ model, state: st, entry, post });
    await cityTalk({ model, state: st, entry, post });
    expect(calls).toBe(1);
    await cityTalk({ model, state: st, entry: { ...entry, feedbackVersion: 1 }, post });
    expect(calls).toBe(2);
  });
});
