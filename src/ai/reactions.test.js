import { describe, it, expect } from 'vitest';
import { model } from '../engine/testModel.js';
import { createState } from '../engine/state.js';
import { parseAiReactions, playTurn, aiGroups, bubblePids, AI_GROUPS } from './reactions.js';
import { buildReactionPayload } from './payload.js';
import { postJson } from './client.js';
import pool from '../test/fixtures/citizens_pool.json';
import phrases from '../test/fixtures/fallback_phrases.json';

const decisionId = model.decisions.find((d) => d.tier === 'C1').id;

describe('parseAiReactions', () => {
  const pids = ['P1', 'P2'];
  it('keeps valid items and drops invalid ones', () => {
    const r = parseAiReactions({ r: [
      { pid: 'P1', b: 2, n: 1, why: 'Treu bancs de la plaça', txt: 'Molt bé' },
      { pid: 'P2', b: 5, n: 0, why: 'x', txt: 'x' },
      { pid: 'P9', b: 0, n: 0, why: 'x', txt: 'x' },
    ] }, model, pids);
    expect(r.overrides).toEqual({ P1: 2 });
    expect(r.texts).toEqual({ P1: 'Molt bé' });
    expect(r.why).toEqual({ P1: { n: 1, why: 'Treu bancs de la plaça', ai: true } });
  });
  it('drops an out-of-range need index but keeps the reason', () => {
    const r = parseAiReactions({ r: [{ pid: 'P1', b: 0, n: 99, why: 'Motiu', txt: 'Ei' }] }, model, pids);
    expect(r.why.P1).toEqual({ n: null, why: 'Motiu', ai: true });
  });
  it('handles null', () => {
    expect(parseAiReactions(null, model, pids)).toEqual({ overrides: {}, texts: {}, why: {} });
  });
});

describe('aiGroups / bubblePids', () => {
  it('only sends affected groups, at most AI_GROUPS', () => {
    const d = model.decisionsById[decisionId];
    const g = aiGroups(model, d);
    expect(g.length).toBeLessThanOrEqual(AI_GROUPS);
    for (const pid of g) expect(d.exposure ? d.exposure[pid] : 1).toBeGreaterThan(0);
  });
  it('picks most for, one in between and most against', () => {
    const s = [10, -8, 2, 0, 5, -1].map((delta, i) => ({ pid: `P${i + 1}`, delta, affected: true }));
    expect(bubblePids(s)).toEqual(['P1', 'P6', 'P2']);
  });
});

describe('playTurn', () => {
  it('offline uses pure engine and fallback phrases for up to 3 groups', async () => {
    const state = createState(model, 42);
    const t = await playTurn({ model, state, decisionId, zoneId: 'Z1', pool, phrases, offline: true });
    expect(t.reactions.length).toBeGreaterThan(0);
    expect(t.reactions.length).toBeLessThanOrEqual(3);
    for (const r of t.reactions) expect(r.source).toBe('fallback');
    expect(t.state.turn).toBe(1);
    expect(t.state.log[0].why).toEqual({});
  });

  it('applies the AI branch, text and reason', async () => {
    const state = createState(model, 42);
    let sent;
    const post = async (url, body) => {
      sent = body;
      return { r: body.grups.map((g) => ({ pid: g.pid, b: 2, n: 0, why: `Motiu ${g.pid}`, txt: 'Text de prova' })) };
    };
    const t = await playTurn({ model, state, decisionId, zoneId: 'Z1', pool, phrases, post });
    expect(sent.grups.length).toBeGreaterThan(0);
    expect(sent.grups[0].br).toHaveLength(3);
    expect(sent.grups[0].necessitats.length).toBeGreaterThan(0);
    for (const g of sent.grups) {
      const s = t.state.lastResult.samples.find((x) => x.pid === g.pid);
      expect(s.branch).toBe(2);
      expect(s.ai).toBe(true);
      expect(t.state.log[0].why[g.pid].why).toBe(`Motiu ${g.pid}`);
    }
    for (const r of t.reactions) if (sent.grups.some((g) => g.pid === r.pid)) expect(r.source).toBe('ai');
  });

  it('falls back when the API returns null', async () => {
    const state = createState(model, 42);
    const t = await playTurn({ model, state, decisionId, zoneId: 'Z1', pool, phrases, post: async () => null });
    for (const r of t.reactions) expect(r.source).toBe('fallback');
  });

  it('plays a locked-tier decision when it comes from a situation', async () => {
    const g4 = model.decisions.find((d) => d.tier === 'G4').id;
    const t = await playTurn({ model, state: createState(model, 42), decisionId: g4, zoneId: 'Z3', pool, phrases, offline: true, situation: true });
    expect(t.state.lastResult.situation).toBe(true);
  });
});

describe('payload', () => {
  it('includes last 3 memory entries only', () => {
    let state = createState(model, 1);
    state = { ...state, zones: { ...state.zones, Z1: { ...state.zones.Z1, memory: [1, 2, 3, 4].map((n) => ({ id: model.decisions[n].id, delta: n })) } } };
    const p = buildReactionPayload(model, state, model.decisions[0], 'Z1', ['P1']);
    expect(p.grups[0].necessitats.length).toBeGreaterThan(0);
    expect(p.memoria.map((m) => m.delta)).toEqual([2, 3, 4]);
    expect(p.zona.landmark).toBeTruthy();
  });
});

describe('postJson', () => {
  it('returns null after the timeout', async () => {
    const slow = (url, { signal }) => new Promise((_, rej) => signal.addEventListener('abort', () => rej(new Error('abort'))));
    expect(await postJson('/x', {}, { timeoutMs: 20, fetchImpl: slow })).toBeNull();
  });
  it('returns null on HTTP error', async () => {
    expect(await postJson('/x', {}, { fetchImpl: async () => ({ ok: false }) })).toBeNull();
  });
});
