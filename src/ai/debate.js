// Debate event: the engine picks 2-3 extreme neighbours of the zone and computes
// every delta; AI only writes the lines (/api/debate) and the final reaction
// (/api/verdict). Any invalid AI answer falls back to data/fallback_phrases.json.
import { applyDebateChoice, debateSides } from '../engine/debate.js';
import { turnRng, citizenOf, fallbackPhrase } from '../engine/citizens.js';
import { buildDebatePayload, decisionInfo, zoneInfo } from './payload.js';
import { postJson, DEBATE_TIMEOUT_MS } from './client.js';

const MAX_WORDS = 20;
const MIN_LINES = 4;
const MAX_LINES = 6;
const trimWords = (t) => String(t).trim().split(/\s+/).slice(0, MAX_WORDS).join(' ');
const validTxt = (t) => typeof t === 'string' && t.trim().length > 0;

// Validates {d:[{who, txt}]}: 4-6 lines, known speakers, all speak, a opens, b answers,
// nobody speaks twice in a row. Returns the lines or null.
export function parseDebateLines(ai, whos) {
  const d = ai?.d;
  if (!Array.isArray(d) || d.length < MIN_LINES || d.length > MAX_LINES) return null;
  if (!d.every((l) => whos.includes(l?.who) && validTxt(l.txt))) return null;
  if (d[0].who !== 'a' || d[1].who !== 'b') return null;
  if (d.some((l, i) => i > 0 && d[i - 1].who === l.who)) return null;
  if (!whos.every((w) => d.some((l) => l.who === w))) return null;
  return d.map((l) => ({ who: l.who, txt: trimWords(l.txt) }));
}

// Speakers of the current debate: [{who, pid, citizen, delta, tag}].
export function debateSpeakers(model, state, pool) {
  const r = state.lastResult;
  const rng = turnRng(state, r.zoneId, 2);
  return Object.entries(debateSides(r)).map(([who, pid]) => {
    const s = r.samples.find((x) => x.pid === pid);
    return { who, pid, citizen: citizenOf(model, r.zoneId, pool, pid, rng), delta: s.delta, tag: s.tag };
  });
}

// Returns { source, speakers, lines: [{who, pid, txt}] }.
export async function requestDebate({ model, state, pool, phrases, offline = false, post = postJson }) {
  const { decisionId, zoneId } = state.lastResult;
  const speakers = debateSpeakers(model, state, pool);
  const byWho = Object.fromEntries(speakers.map((s) => [s.who, s]));
  const payload = buildDebatePayload(model, model.decisionsById[decisionId], zoneId, speakers, state.lastResult);
  const ai = offline ? null : await post('/api/debate', payload, { timeoutMs: DEBATE_TIMEOUT_MS });
  const lines = parseDebateLines(ai, Object.keys(byWho));
  if (lines) return { source: 'ai', speakers, lines: lines.map((l) => ({ ...l, pid: byWho[l.who].pid })) };

  const zone = model.zonesById[zoneId];
  const rng = turnRng(state, zoneId, 1);
  const order = byWho.c ? ['a', 'b', 'c', 'a', 'b'] : ['a', 'b', 'a', 'b'];
  return {
    source: 'fallback',
    speakers,
    lines: order.map((who) => {
      const s = byWho[who];
      const vars = { nom: s.citizen.name, landmark: zone.landmark, zona: zone.name };
      return { who, pid: s.pid, txt: fallbackPhrase(phrases, s.tag, vars, rng, s.pid) };
    }),
  };
}

const verdictTag = (d) => (d > 0 ? 'content' : d < 0 ? 'molest' : 'neutral');

// Applies the choice (engine) and returns { state, reaction: { source, lines: [{who, pid, txt, delta}] } }.
export async function resolveDebate({ model, state, debate, choice, phrases, offline = false, post = postJson }) {
  const next = applyDebateChoice(state, model, choice);
  const r = next.lastResult;
  const { deltas } = r.debate;
  const { speakers } = debate;

  const payload = {
    decisio: decisionInfo(model, model.decisionsById[r.decisionId], r),
    zona: zoneInfo(model, r.zoneId),
    tria: choice === 'mediate' ? 'mediar' : choice,
    veins: speakers.map((s) => ({ who: s.who, nom: s.citizen.name, perfil: s.pid, delta: deltas[s.pid] })),
  };
  const ai = offline ? null : await post('/api/verdict', payload);
  const got = Array.isArray(ai?.r) ? ai.r : [];
  const ok = got.length === speakers.length && got.every((l, i) => l?.who === speakers[i].who && validTxt(l.txt));

  const zone = model.zonesById[r.zoneId];
  const rng = turnRng(state, r.zoneId, 3);
  const lines = speakers.map((s, i) => ({
    who: s.who,
    pid: s.pid,
    delta: deltas[s.pid],
    txt: ok ? trimWords(got[i].txt)
      : fallbackPhrase(phrases, verdictTag(deltas[s.pid]), { nom: s.citizen.name, landmark: zone.landmark, zona: zone.name }, rng, s.pid),
  }));
  return { state: next, reaction: { source: ok ? 'ai' : 'fallback', lines } };
}
