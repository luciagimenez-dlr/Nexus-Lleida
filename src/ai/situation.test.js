import { describe, it, expect } from 'vitest';
import { model } from '../engine/testModel.js';
import { createState } from '../engine/state.js';
import { SITUATIONS } from '../content/situations.js';
import { requestSituation } from './situation.js';
import pool from '../test/fixtures/citizens_pool.json';

const situation = SITUATIONS[0];

describe('requestSituation', () => {
  it('uses the curated lines offline', async () => {
    const r = await requestSituation({ model, state: createState(model, 42), situation, pool, offline: true });
    expect(r.source).toBe('fallback');
    expect(r.lines).toHaveLength(situation.lines.length);
    expect(r.speakers.map((s) => s.pid)).toEqual(Object.values(situation.sides));
  });

  it('accepts a valid AI argument and sends each side its needs', async () => {
    let sent;
    const post = async (url, body) => {
      sent = body;
      return { d: [{ who: 'a', txt: 'u' }, { who: 'b', txt: 'dos' }, { who: 'c', txt: 'tres' }, { who: 'a', txt: 'quatre' }] };
    };
    const r = await requestSituation({ model, state: createState(model, 42), situation, pool, post });
    expect(r.source).toBe('ai');
    expect(r.lines[2]).toMatchObject({ who: 'c', pid: situation.sides.c, txt: 'tres' });
    expect(sent.veins[0].necessitats.length).toBeGreaterThan(0);
  });

  it('falls back on an invalid AI answer', async () => {
    const r = await requestSituation({ model, state: createState(model, 42), situation, pool, post: async () => ({ d: [{ who: 'b', txt: 'x' }] }) });
    expect(r.source).toBe('fallback');
  });
});
