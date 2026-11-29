import { describe, it, expect } from 'vitest';
import { requestDebate, resolveDebate, parseDebateLines } from './debate.js';
import { createState, applyDecision } from '../engine/state.js';
import { model } from '../engine/testModel.js';
import pool from '../test/fixtures/citizens_pool.json';
import phrases from '../test/fixtures/fallback_phrases.json';

function polarized() {
  const s1 = applyDecision(createState(model, 42), model, model.decisions[0].id, 'Z1');
  return { ...s1, lastResult: { ...s1.lastResult, polarization: { ...s1.lastResult.polarization, polarized: true } } };
}
const lines = (whos) => ({ d: whos.map((who) => ({ who, txt: `línia ${who}` })) });

describe('parseDebateLines', () => {
  it('accepts 4-6 alternating lines where everybody speaks', () => {
    expect(parseDebateLines(lines(['a', 'b', 'a', 'b']), ['a', 'b'])).toHaveLength(4);
    expect(parseDebateLines(lines(['a', 'b', 'c', 'a', 'c', 'b']), ['a', 'b', 'c'])).toHaveLength(6);
  });
  it('rejects malformed answers', () => {
    expect(parseDebateLines(lines(['a', 'b', 'a']), ['a', 'b'])).toBeNull();
    expect(parseDebateLines(lines(['a', 'b', 'a', 'b', 'a', 'b', 'a']), ['a', 'b'])).toBeNull();
    expect(parseDebateLines(lines(['a', 'b', 'a', 'b']), ['a', 'b', 'c'])).toBeNull();
    expect(parseDebateLines(lines(['a', 'b', 'b', 'a']), ['a', 'b'])).toBeNull();
    expect(parseDebateLines(lines(['b', 'a', 'b', 'a']), ['a', 'b'])).toBeNull();
    expect(parseDebateLines(lines(['a', 'b', 'c', 'b']), ['a', 'b'])).toBeNull();
    expect(parseDebateLines({ d: [{ who: 'a', txt: '' }] }, ['a', 'b'])).toBeNull();
    expect(parseDebateLines(null, ['a', 'b'])).toBeNull();
  });
});

describe('requestDebate', () => {
  it('uses zone citizens of the extreme profiles and fallback phrases offline', async () => {
    const s = polarized();
    const { maxProfile, minProfile } = s.lastResult.polarization;
    const fb = await requestDebate({ model, state: s, pool, phrases, offline: true });
    expect(fb.source).toBe('fallback');
    expect(fb.speakers[0].pid).toBe(maxProfile);
    expect(fb.speakers[1].pid).toBe(minProfile);
    expect(fb.speakers.length).toBeGreaterThanOrEqual(2);
    expect(fb.lines.length).toBeGreaterThanOrEqual(4);
    expect(fb.lines.slice(0, 2).map((l) => l.pid)).toEqual([maxProfile, minProfile]);
    expect(fb.lines.every((l) => l.txt)).toBe(true);
  });
  it('sends the speakers and uses valid AI lines', async () => {
    const s = polarized();
    let sent;
    const post = async (url, body) => {
      sent = body;
      const whos = body.veins.map((v) => v.who);
      return lines(whos.length === 3 ? ['a', 'b', 'c', 'a', 'b'] : ['a', 'b', 'a', 'b']);
    };
    const ai = await requestDebate({ model, state: s, pool, phrases, post });
    expect(sent.veins[0]).toMatchObject({ who: 'a', perfil: expect.stringContaining(s.lastResult.polarization.maxProfile) });
    expect(sent.veins[0].nom).toBeTruthy();
    expect(ai.source).toBe('ai');
    expect(ai.lines[1].pid).toBe(s.lastResult.polarization.minProfile);
  });
});

describe('resolveDebate', () => {
  it('applies engine deltas and uses fallback text offline', async () => {
    const s = polarized();
    const debate = await requestDebate({ model, state: s, pool, phrases, offline: true });
    const { state, reaction } = await resolveDebate({ model, state: s, debate, choice: 'b', phrases, offline: true });
    expect(state.lastResult.debate.choice).toBe('b');
    expect(reaction.source).toBe('fallback');
    expect(reaction.lines).toHaveLength(debate.speakers.length);
    expect(reaction.lines[1].delta).toBeGreaterThan(0);
    expect(reaction.lines[0].delta).toBeLessThan(0);
  });
  it('uses AI text but keeps engine deltas', async () => {
    const s = polarized();
    const debate = await requestDebate({ model, state: s, pool, phrases, offline: true });
    let sent;
    const post = async (url, body) => { sent = body; return { r: body.veins.map((v) => ({ who: v.who, txt: `Diu ${v.who}` })) }; };
    const { state, reaction } = await resolveDebate({ model, state: s, debate, choice: 'mediate', phrases, post });
    expect(sent.tria).toBe('mediar');
    expect(reaction.source).toBe('ai');
    expect(reaction.lines[0].txt).toBe('Diu a');
    expect(reaction.lines[0].delta).toBe(state.lastResult.debate.deltas[reaction.lines[0].pid]);
  });
  it('falls back on malformed AI output', async () => {
    const s = polarized();
    const debate = await requestDebate({ model, state: s, pool, phrases, offline: true });
    const post = async () => ({ r: [{ who: 'b', txt: 'x' }] });
    const { reaction } = await resolveDebate({ model, state: s, debate, choice: 'a', phrases, post });
    expect(reaction.source).toBe('fallback');
  });
});
