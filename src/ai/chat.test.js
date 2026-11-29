import { describe, it, expect } from 'vitest';
import { citizenReply, judgeChat, chatFull } from './chat.js';
import { CHAT_MAX_DELTA } from '../engine/chat.js';
import { model } from '../engine/testModel.js';

const ctx = {
  model, decisionId: model.decisions[0].id, zoneId: model.zones[0].id, pid: 'P1',
  citizen: { name: 'Montserrat', age: 78, bio: 'x' }, delta: -30,
};
const hist = [{ who: 'citizen', txt: 'hola' }, { who: 'player', txt: 'escolta' }];

describe('chat client', () => {
  it('returns null offline or on failure (button stays hidden)', async () => {
    expect(await citizenReply(ctx, [], { offline: true })).toBeNull();
    expect(await citizenReply(ctx, [], { post: async () => null })).toBeNull();
  });
  it('trims replies to 25 words', async () => {
    const txt = Array.from({ length: 40 }, (_, i) => `p${i}`).join(' ');
    const r = await citizenReply(ctx, [], { post: async () => ({ txt }) });
    expect(r.split(' ')).toHaveLength(25);
  });
  it('bounds the judged delta', async () => {
    const post = async () => ({ score_jugador: 10, score_ciutada: 0, veredicte: 'Molt bé', canvi_postura: 9 });
    expect((await judgeChat(ctx, hist, { post })).delta).toBe(CHAT_MAX_DELTA);
    const local = await judgeChat(ctx, hist, { post: async () => ({}) });
    expect(local.verdict.local).toBe(true);
    expect(await judgeChat(ctx, [hist[0]], { post })).toEqual({ verdict: null, delta: 0 });
  });
  it('stops after 3 exchanges', () => {
    const h = [1, 2, 3].flatMap(() => [{ who: 'player', txt: 'a' }, { who: 'citizen', txt: 'b' }]);
    expect(chatFull(h)).toBe(true);
    expect(chatFull(hist)).toBe(false);
  });
});
