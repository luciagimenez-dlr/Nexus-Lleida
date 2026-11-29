import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createState, applyDecision } from './state.js';
import {
  capAdjustment, adjustLimit, applyOpinion, pendingEntries, shouldRunRound, markRead, unreadTotal,
  expectedDelta, zoneHeat, zoneProfileGrid, closeRound, ADJUST_CAP, ROUND_EVERY_MS,
} from './opinion.js';
import { explainDecision } from './explain.js';

const c1 = model.decisions.filter((d) => d.tier === 'C1').map((d) => d.id);

describe('capAdjustment (30% limit)', () => {
  it('passes a request within the limit', () => {
    expect(capAdjustment(20, 0, 4)).toBe(4);
  });
  it('clips a single request to 30% of |original|', () => {
    expect(capAdjustment(20, 0, 50)).toBe(6);
    expect(capAdjustment(20, 0, -50)).toBe(-6);
    expect(capAdjustment(-20, 0, 50)).toBe(6);
  });
  it('limits the cumulative adjustment across rounds', () => {
    let acc = 0;
    for (let i = 0; i < 10; i++) acc += capAdjustment(25, acc, 3);
    expect(acc).toBe(7); // floor(25 * 0.3)
  });
  it('allows moving back after hitting the limit', () => {
    expect(capAdjustment(20, 6, -10)).toBe(-10);
    expect(capAdjustment(20, 6, -20)).toBe(-12);
  });
  it('original 0 allows no adjustment', () => {
    expect(capAdjustment(0, 0, 10)).toBe(0);
  });
  it('never exceeds the limit for random inputs', () => {
    for (let o = -100; o <= 100; o += 7) {
      let acc = 0;
      for (const r of [40, -90, 13, 77, -5, 200]) {
        acc += capAdjustment(o, acc, r);
        expect(Math.abs(acc)).toBeLessThanOrEqual(Math.abs(o) * ADJUST_CAP);
      }
    }
  });
  it('limit is floor(30%)', () => {
    expect(adjustLimit(-45)).toBe(13);
  });
});

describe('applyOpinion', () => {
  const played = () => applyDecision(applyDecision(createState(model, 42), model, c1[0], 'Z1'), model, c1[1], 'Z3');

  it('logs every decision and keeps first one pending once a later one exists', () => {
    const st = played();
    expect(st.log.map((e) => e.turn)).toEqual([1, 2]);
    expect(pendingEntries(st).map((e) => e.turn)).toEqual([1]);
  });

  it('respects the 30% cap per profile over many rounds and leaves influence alone', () => {
    let st = played();
    const e0 = st.log[0];
    const pid = [...e0.samples].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0].pid;
    const original = e0.samples.find((s) => s.pid === pid).delta;
    for (let r = 0; r < 6; r++) {
      for (const b of [0, 1, 2]) st = applyOpinion(st, model, 1, [{ pid, b, txt: 'x' }], r + 1);
    }
    const e = st.log[0];
    expect(Math.abs(e.adjust[pid])).toBeLessThanOrEqual(Math.abs(original) * ADJUST_CAP);
    const sumAdj = e.voices.reduce((a, v) => a + v.adj, 0);
    expect(sumAdj).toBe(e.adjust[pid]);
    expect(st.influence).toBe(played().influence);
  });

  it('moves profile satisfaction by exactly the applied increment', () => {
    const st = played();
    const s = st.log[0].samples.find((x) => Math.abs(x.delta) >= 10);
    const next = applyOpinion(st, model, 1, [{ pid: s.pid, b: s.branch === 0 ? 2 : 0, txt: 'x' }]);
    const v = next.log[0].voices.at(-1);
    expect(next.profiles[s.pid] - st.profiles[s.pid]).toBe(v.adj);
    expect(next.log[0].unread).toBe(1);
    expect(next.log[0].feedbackVersion).toBe(1);
  });

  it('does not mutate the previous state', () => {
    const st = played();
    const snap = structuredClone(st);
    applyOpinion(st, model, 1, [{ pid: 'P1', b: 2, txt: 'x' }]);
    expect(st).toEqual(snap);
  });

  it('closes the round and tracks unread', () => {
    let st = played();
    st = applyOpinion(st, model, 1, [{ pid: 'P1', b: 0, txt: 'a' }, { pid: 'P2', b: 1, txt: 'b' }]);
    expect(unreadTotal(st)).toBe(2);
    expect(pendingEntries(st)).toEqual([]);
    st = markRead(st, 1);
    expect(unreadTotal(st)).toBe(0);
    expect(closeRound(played(), [1]).log[0].lastRoundTurn).toBe(2);
  });
});

describe('rounds trigger', () => {
  it('every 3 turns or 60 s, only with pending decisions', () => {
    expect(shouldRunRound({ turn: 3, lastRoundTurn: 0, msSinceLastRound: 0, pending: 2 })).toBe(true);
    expect(shouldRunRound({ turn: 2, lastRoundTurn: 0, msSinceLastRound: ROUND_EVERY_MS, pending: 1 })).toBe(true);
    expect(shouldRunRound({ turn: 2, lastRoundTurn: 0, msSinceLastRound: 1000, pending: 1 })).toBe(false);
    expect(shouldRunRound({ turn: 9, lastRoundTurn: 0, msSinceLastRound: 1e9, pending: 0 })).toBe(false);
  });
});

describe('decision view data', () => {
  it('expected delta stays within ±S and explanation has steps', () => {
    const st = applyDecision(createState(model, 42), model, c1[0], 'Z1');
    const d = model.decisionsById[c1[0]];
    for (const p of model.profiles) expect(Math.abs(expectedDelta(model, d, p.id))).toBeLessThanOrEqual(model.tiers[d.tier].S);
    const steps = explainDecision(model, st.log[0]);
    expect(steps.length).toBe(4);
    expect(steps[1].lines).toHaveLength(12);
    const heat = zoneHeat(model, st.log[0]);
    expect(heat.Z1).toBeCloseTo(st.lastResult.zoneImpact.Z1.overall);
  });
  it('zone x profile grid matches zone deltas before any opinion', () => {
    const st = applyDecision(createState(model, 42), model, c1[0], 'Z1');
    const grid = zoneProfileGrid(model, st.log[0]);
    expect(Object.keys(grid)).toEqual(model.zones.map((z) => z.id));
    for (const z of model.zones) expect(grid[z.id]).toEqual(st.lastResult.zoneImpact[z.id].deltas);
  });
});
