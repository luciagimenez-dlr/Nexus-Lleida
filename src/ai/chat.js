// Bloc F client: 1:1 chat with a citizen (/api/chat, fast model) and one final
// judgement (/api/judge, smart model). The engine turns the judgement into a
// bounded delta. No AI or > AI_TIMEOUT_MS on the opening line -> no chat offered.
import { parseVerdict, chatDelta, localVerdict, CHAT_MAX_EXCHANGES } from '../engine/chat.js';
import { decisionInfo, zoneInfo } from './payload.js';
import { needsOf } from '../engine/why.js';
import { ROLES } from '../engine/role.js';
import { postJson, AI_TIMEOUT_MS, DEBATE_TIMEOUT_MS } from './client.js';

const MAX_WORDS = 25;
export const PLAYER_MAX_CHARS = 200;
const trimWords = (t) => String(t).trim().split(/\s+/).slice(0, MAX_WORDS).join(' ');

// ctx: { model, decisionId, zoneId, pid, citizen, delta, need?, why?, label?, role? }
// role: who the player is in this chat ('vei' | 'govern'), not who took the decision.
export function chatPayload({ model, decisionId, zoneId, pid, citizen, delta, need, why, label, role = 'vei' }, history) {
  const p = model.profiles.find((x) => x.id === pid);
  return {
    ciutada: {
      nom: citizen.name, edat: citizen.age, bio: citizen.bio,
      perfil: `${p.id} ${p.short}`, necessitats: needsOf(p),
    },
    necessitat: need || null,
    motiu: why || null,
    zona: zoneInfo(model, zoneId),
    decisio: { ...decisionInfo(model, model.decisionsById[decisionId], { label }), delta },
    jugador: ROLES[role].prompt,
    historial: history.map((h) => ({ qui: h.who === 'player' ? 'jugador' : 'ciutada', txt: h.txt })),
  };
}

// One citizen line, or null on any failure/timeout.
export async function citizenReply(ctx, history, { offline = false, post = postJson } = {}) {
  if (offline) return null;
  const ai = await post('/api/chat', chatPayload(ctx, history), { timeoutMs: AI_TIMEOUT_MS });
  return typeof ai?.txt === 'string' && ai.txt.trim() ? trimWords(ai.txt) : null;
}

export const exchanges = (history) => history.filter((h) => h.who === 'player').length;
export const chatFull = (history) => exchanges(history) >= CHAT_MAX_EXCHANGES;

// Judges the chat (one AI call) and computes the bounded delta.
// If the AI judge fails, the engine's localVerdict decides instead, so a chat
// always counts. Returns { verdict, delta }; verdict null only with no exchanges.
export async function judgeChat(ctx, history, { offline = false, post = postJson } = {}) {
  if (!exchanges(history)) return { verdict: null, delta: 0 };
  const ai = offline ? null
    : await post('/api/judge', chatPayload(ctx, history), { timeoutMs: DEBATE_TIMEOUT_MS });
  const topic = ctx.label ?? ctx.model.decisionsById[ctx.decisionId]?.title;
  const verdict = parseVerdict(ai) ?? localVerdict({ history, need: ctx.need, topic });
  return { verdict, delta: chatDelta(verdict) };
}
