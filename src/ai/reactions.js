// Turn orchestration: draw citizens → ask AI for branches → engine applies them → texts.
// Any AI failure falls back to the pure engine + fallback phrases.
import { applyDecision } from '../engine/state.js';
import { addTurnVoices } from '../engine/opinion.js';
import { turnRng, drawCitizens, mostAffected, fallbackPhrase } from '../engine/citizens.js';
import { buildReactionPayload } from './payload.js';
import { postJson } from './client.js';

const MAX_WORDS = 20;
const trimWords = (t) => String(t).trim().split(/\s+/).slice(0, MAX_WORDS).join(' ');

// Validates the AI answer against the citizens sent. Returns { overrides: {pid: b}, texts: {id: txt} }.
export function parseAiReactions(ai, citizens) {
  const overrides = {};
  const texts = {};
  if (!Array.isArray(ai?.r)) return { overrides, texts };
  for (const item of ai.r) {
    const c = citizens.find((x) => x.id === item?.id);
    if (!c || !Number.isInteger(item.b) || item.b < 0 || item.b > 2) continue;
    if (typeof item.txt !== 'string' || !item.txt.trim()) continue;
    overrides[c.pid] = item.b;
    texts[c.id] = trimWords(item.txt);
  }
  return { overrides, texts };
}

export async function playTurn({ model, state, decisionId, zoneId, pool, phrases, offline = false, post = postJson, paramValue }) {
  const decision = model.decisionsById[decisionId];
  const zone = model.zonesById[zoneId];
  const rng = turnRng(state, zoneId);
  const citizens = drawCitizens(model, zoneId, pool, rng, 3);
  const affected = mostAffected(model, decision, citizens, 2);

  const ai = offline ? null : await post('/api/react', buildReactionPayload(model, state, decision, zoneId, affected));
  const { overrides, texts } = parseAiReactions(ai, affected);

  const next = applyDecision(state, model, decisionId, zoneId, overrides, { paramValue });
  const samples = next.lastResult.samples;
  const reactions = affected.map((c) => {
    const s = samples.find((x) => x.pid === c.pid);
    const ai = c.id in texts;
    const txt = ai ? texts[c.id] : fallbackPhrase(phrases, s.tag, { nom: c.name, landmark: zone.landmark, zona: zone.name }, rng, c.pid);
    return { citizen: c, pid: c.pid, tag: s.tag, delta: s.delta, txt, source: ai ? 'ai' : 'fallback' };
  });
  const voices = reactions.map((r) => ({ pid: r.pid, b: samples.find((x) => x.pid === r.pid).branch, tag: r.tag, txt: r.txt, name: r.citizen.name }));
  return { state: addTurnVoices(next, next.turn, voices), citizens, reactions };
}
