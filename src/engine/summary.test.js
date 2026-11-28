import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createState, applyDecision } from './state.js';
import { applyOpinion } from './opinion.js';
import { profileShares, groupRows, groupBalance, priorities, headline, roundChanges } from './summary.js';

const c1 = model.decisions.filter((d) => d.tier === 'C1').map((d) => d.id);
const play = (st, i) => applyDecision(st, model, c1[i % c1.length], model.zones[i % model.zones.length].id);

describe('summary', () => {
  it('profile shares sum to 1', () => {
    const s = profileShares(model);
    expect(Object.values(s).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
    expect(Object.values(s).every((v) => v >= 0)).toBe(true);
  });

  it('groupRows: 12 rows, affected first, sorted by final delta', () => {
    const st = play(createState(model, 7), 0);
    const rows = groupRows(st.log[0]);
    expect(rows).toHaveLength(12);
    const aff = rows.filter((r) => r.affected);
    for (let i = 1; i < aff.length; i++) expect(aff[i - 1].final).toBeGreaterThanOrEqual(aff[i].final);
    expect(rows.findIndex((r) => !r.affected)).toBe(rows.some((r) => !r.affected) ? aff.length : -1);
  });

  it('balance is the share-weighted sum of final deltas up to a turn', () => {
    let st = createState(model, 3);
    for (let i = 0; i < 3; i++) st = play(st, i);
    const share = profileShares(model);
    const b1 = groupBalance(model, st.log, 1);
    const e = st.log[0];
    for (const s of e.samples) expect(b1[s.pid]).toBeCloseTo(s.delta * share[s.pid], 9);
    const all = groupBalance(model, st.log);
    const p = 'P1';
    expect(all[p]).toBeCloseTo(st.log.reduce((a, x) => a + x.samples.find((s) => s.pid === p).delta * share[p], 0), 9);
  });

  it('prioritized are positive, forgotten are negative, disjoint', () => {
    let st = createState(model, 11);
    for (let i = 0; i < 5; i++) st = play(st, i);
    const { balance, prioritized, forgotten } = priorities(model, st.log);
    prioritized.forEach((p) => expect(balance[p]).toBeGreaterThan(0));
    forgotten.forEach((p) => expect(balance[p]).toBeLessThan(0));
    expect(prioritized.filter((p) => forgotten.includes(p))).toEqual([]);
    if (forgotten.length > 1) expect(balance[forgotten[0]]).toBeLessThanOrEqual(balance[forgotten[1]]);
  });

  it('headline is one sentence with the city delta', () => {
    const st = play(createState(model, 5), 1);
    const h = headline(st.log[0], (p) => `G${p}`);
    expect(h.endsWith('.')).toBe(true);
    expect(h.split('. ')).toHaveLength(1);
    expect(h).toContain('la ciutat');
  });

  it('headline variants without losers or winners', () => {
    const base = { cityDelta: 2, adjust: { P1: 0, P2: 0 }, samples: [{ pid: 'P1', delta: 4, affected: true }, { pid: 'P2', delta: 0, affected: true }] };
    expect(headline(base, (p) => p)).toBe('Hi guanyen P1 i ningú no hi perd; la ciutat +2.');
    const none = { cityDelta: 0, adjust: { P1: 0 }, samples: [{ pid: 'P1', delta: 0, affected: false }] };
    expect(headline(none, (p) => p)).toBe('Ningú no ho nota gaire; la ciutat 0.');
  });

  it('roundChanges lists only new non-zero adjustments', () => {
    let st = createState(model, 9);
    st = play(st, 0);
    st = play(st, 1);
    const e = st.log[0];
    const big = [...e.samples].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0];
    const b = big.branch === 0 ? 2 : 0;
    const next = applyOpinion(st, model, e.turn, [{ pid: big.pid, b, txt: 'x' }]);
    const ch = roundChanges(st, next);
    const adj = next.log[0].adjust[big.pid];
    expect(ch).toEqual(adj ? [{ turn: e.turn, zoneId: e.zoneId, pid: big.pid, adj }] : []);
    expect(roundChanges(next, next)).toEqual([]);
  });
});
