import { describe, it, expect } from 'vitest';
import { model } from '../engine/testModel.js';
import { createState } from '../engine/state.js';
import { parseAiReactions, playTurn, requestDebate } from './reactions.js';
import { buildReactionPayload } from './payload.js';
import { postJson } from './client.js';
import pool from '../mocks/citizens_pool.json';
import phrases from '../mocks/fallback_phrases.json';

const decisionId = model.decisions.find((d) => d.tier === 'C1').id;

describe('parseAiReactions', () => {
  const cs = [{ id: 'c1', pid: 'P1' }, { id: 'c2', pid: 'P2' }];
  it('keeps valid items and drops invalid ones', () => {
    const r = parseAiReactions({ r: [
      { id: 'c1', b: 2, txt: 'Molt bé' },
      { id: 'c2', b: 5, txt: 'x' },
      { id: 'zz', b: 0, txt: 'x' },
    ] }, cs);
    expect(r.overrides).toEqual({ P1: 2 });
    expect(r.texts).toEqual({ c1: 'Molt bé' });
  });
  it('handles null', () => {
    expect(parseAiReactions(null, cs)).toEqual({ overrides: {}, texts: {} });
  });
});

describe('playTurn', () => {
  it('offline uses pure engine and fallback phrases for 2 citizens', async () => {
    const state = createState(model, 42);
    const t = await playTurn({ model, state, decisionId, zoneId: 'Z1', pool, phrases, offline: true });
    expect(t.citizens).toHaveLength(3);
    expect(t.reactions).toHaveLength(2);
    for (const r of t.reactions) expect(r.source).toBe('fallback');
    expect(t.state.turn).toBe(1);
  });

  it('applies the AI branch and text', async () => {
    const state = createState(model, 42);
    let sent;
    const post = async (url, body) => {
      sent = body;
      return { r: body.ciutadans.map((c) => ({ id: c.id, b: 2, txt: 'Text de prova' })) };
    };
    const t = await playTurn({ model, state, decisionId, zoneId: 'Z1', pool, phrases, post });
    expect(sent.ciutadans).toHaveLength(2);
    expect(sent.ciutadans[0].br).toHaveLength(3);
    for (const r of t.reactions) {
      expect(r.source).toBe('ai');
      const s = t.state.lastResult.samples.find((x) => x.pid === r.pid);
      expect(s.branch).toBe(2);
      expect(s.ai).toBe(true);
    }
  });

  it('falls back when the API returns null', async () => {
    const state = createState(model, 42);
    const t = await playTurn({ model, state, decisionId, zoneId: 'Z1', pool, phrases, post: async () => null });
    for (const r of t.reactions) expect(r.source).toBe('fallback');
  });
});

describe('payload', () => {
  it('includes last 3 memory entries only', () => {
    let state = createState(model, 1);
    state = { ...state, zones: { ...state.zones, Z1: { ...state.zones.Z1, memory: [1, 2, 3, 4].map((n) => ({ id: model.decisions[n].id, delta: n })) } } };
    const p = buildReactionPayload(model, state, model.decisions[0], 'Z1', []);
    expect(p.memoria.map((m) => m.delta)).toEqual([2, 3, 4]);
    expect(p.zona.landmark).toBeTruthy();
  });
});

describe('requestDebate', () => {
  it('returns 4 alternating lines (AI or fallback)', async () => {
    const state0 = createState(model, 42);
    const t = await playTurn({ model, state: state0, decisionId, zoneId: 'Z1', pool, phrases, offline: true });
    const { maxProfile, minProfile } = t.state.lastResult.polarization;
    const fb = await requestDebate({ model, state: t.state, phrases, offline: true });
    expect(fb.source).toBe('fallback');
    expect(fb.lines.map((l) => l.pid)).toEqual([maxProfile, minProfile, maxProfile, minProfile]);
    const post = async () => ({ d: ['a', 'b', 'a', 'b'].map((who) => ({ who, txt: `línia ${who}` })) });
    const ai = await requestDebate({ model, state: t.state, phrases, post });
    expect(ai.source).toBe('ai');
    expect(ai.lines[1].pid).toBe(minProfile);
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
