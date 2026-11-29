import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { createState, applyDecision } from './state.js';
import { verdictOf, needsOf, guessNeed, explainGroups, attachWhy, surpriseOf, factorsOf } from './why.js';

const play = (id, zone = 'Z1', seed = 42) => {
  const s = applyDecision(createState(model, seed), model, id, zone);
  return { state: s, entry: s.log[0] };
};
const c1 = model.decisions.find((d) => d.tier === 'C1' && d.exposure).id;

describe('verdictOf', () => {
  it('maps deltas to the challenge words', () => {
    expect(verdictOf(10, 25)).toBe('molt_satisfet');
    expect(verdictOf(3, 25)).toBe('satisfet');
    expect(verdictOf(0, 25)).toBe('indiferent');
    expect(verdictOf(-3, 25)).toBe('perjudicat');
    expect(verdictOf(-8, 25)).toBe('molt_perjudicat');
    expect(verdictOf(20, 25, false)).toBe('no_afectat');
  });
});

describe('needs', () => {
  it('splits triggers', () => {
    expect(needsOf({ triggers: 'Bancs, ombra ,silenci' })).toEqual(['Bancs', 'ombra', 'silenci']);
  });
  it('guesses the need that overlaps the title', () => {
    const p = { triggers: 'Pipicans amplis,fonts,papereres' };
    expect(guessNeed(p, { title: 'Reforçar papereres als parcs' })).toBe(2);
    expect(guessNeed(p, { title: 'Res a veure' })).toBe(-1);
  });
});

describe('explainGroups', () => {
  it('returns one row per group, affected first and sorted by delta', () => {
    const { entry } = play(c1);
    const rows = explainGroups(model, entry);
    expect(rows).toHaveLength(12);
    const aff = rows.filter((r) => r.affected);
    for (let i = 1; i < aff.length; i++) expect(aff[i - 1].delta).toBeGreaterThanOrEqual(aff[i].delta);
    expect(rows.slice(aff.length).every((r) => !r.affected && r.verdict === 'no_afectat')).toBe(true);
    for (const r of aff) {
      expect(r.why).toBeTruthy();
      if (r.need) expect(r.why).toContain(r.need);
      expect(r.factors[0].kind).toBe('exposure');
    }
  });

  it('uses AI reasons when attached and valid', () => {
    const { state, entry } = play(c1);
    const pid = explainGroups(model, entry).find((r) => r.affected).pid;
    const next = attachWhy(state, entry.turn, { [pid]: { n: 1, why: 'Perquè sí', ai: true } });
    const row = explainGroups(model, next.log[0]).find((r) => r.pid === pid);
    expect(row.why).toBe('Perquè sí');
    expect(row.ai).toBe(true);
    expect(row.need).toBe(needsOf(model.profiles.find((p) => p.id === pid))[1]);
  });

  it('reports fatigue when the same sector repeats in the zone', () => {
    const d1 = model.decisions.find((d) => d.tier === 'C1');
    const d2 = model.decisions.find((d) => d.tier === 'C1' && d.sector === d1.sector && d.id !== d1.id);
    let s = applyDecision(createState(model, 1), model, d1.id, 'Z3');
    s = applyDecision(s, model, d2.id, 'Z3');
    const e = s.log[1];
    const f = factorsOf(model, e, e.samples.find((x) => x.affected));
    expect(f.some((x) => x.kind === 'fatigue')).toBe(true);
  });
});

describe('surpriseOf', () => {
  it('flags minority branches only', () => {
    const code = Object.keys(model.curves).find((k) => model.curves[k].some((b) => b.prob < 0.2));
    const i = model.curves[code].findIndex((b) => b.prob < 0.2);
    expect(surpriseOf(model, { code, branch: i }).text).toMatch(/1 de cada/);
    const j = model.curves[code].findIndex((b) => b.prob >= 0.2);
    expect(surpriseOf(model, { code, branch: j })).toBeNull();
  });
});
