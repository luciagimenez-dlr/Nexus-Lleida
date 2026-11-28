// Opinion rounds (one /api/opinion call for all pending decisions) and the
// "Què es diu a la ciutat" summary (/api/city, cached per feedbackVersion).
import { pendingEntries, applyOpinion, closeRound, MAX_VOICES_PER_ROUND, finalDelta } from '../engine/opinion.js';
import { decisionInfo, zoneInfo } from './payload.js';
import { postJson, DEBATE_TIMEOUT_MS } from './client.js';

const MAX_WORDS = 20;
const trimWords = (t) => String(t).trim().split(/\s+/).slice(0, MAX_WORDS).join(' ');
const OPINION_TIMEOUT_MS = 8000;

const topProfiles = (model, entry, k = 4) =>
  [...entry.samples]
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, k)
    .map((s) => ({
      pid: s.pid,
      perfil: model.profiles.find((p) => p.id === s.pid).short,
      delta: finalDelta(entry, s.pid),
      br: model.curves[s.code].map((b) => b.tag),
    }));

export function buildOpinionPayload(model, state, entries) {
  return {
    cronologia: state.log.map((e) => ({ t: e.turn, titol: model.decisionsById[e.decisionId].title, zona: model.zonesById[e.zoneId].name })),
    pendents: entries.map((e) => ({
      t: e.turn,
      decisio: decisionInfo(model, model.decisionsById[e.decisionId]),
      zona: zoneInfo(model, e.zoneId),
      afectats: topProfiles(model, e),
      veus: e.voices.slice(-3).map((v) => `${v.pid}: ${v.txt}`),
    })),
  };
}

// Validates {o:[{t, v:[{pid,b,txt}]}]} against the pending entries. Returns {turn: voices[]}.
export function parseOpinion(ai, entries) {
  const out = {};
  if (!Array.isArray(ai?.o)) return out;
  const turns = new Set(entries.map((e) => e.turn));
  for (const item of ai.o) {
    if (!turns.has(item?.t) || !Array.isArray(item.v) || out[item.t]) continue;
    const voices = item.v
      .filter((v) => /^P(1[0-2]|[1-9])$/.test(v?.pid) && Number.isInteger(v.b) && v.b >= 0 && v.b <= 2 && typeof v.txt === 'string' && v.txt.trim())
      .slice(0, MAX_VOICES_PER_ROUND)
      .map((v) => ({ pid: v.pid, b: v.b, txt: trimWords(v.txt) }));
    if (voices.length) out[item.t] = voices;
  }
  return out;
}

// One call for all pending decisions. Offline or failure: no new voices (no invented adjustments).
export async function runOpinionRound({ model, state, offline = false, post = postJson }) {
  const entries = pendingEntries(state);
  if (!entries.length) return { state, added: 0 };
  const ai = offline ? null : await post('/api/opinion', buildOpinionPayload(model, state, entries), { timeoutMs: OPINION_TIMEOUT_MS });
  const byTurn = parseOpinion(ai, entries);
  let next = state;
  let added = 0;
  for (const e of entries) {
    const voices = byTurn[e.turn];
    if (!voices) continue;
    next = applyOpinion(next, model, e.turn, voices, e.rounds + 1);
    added += voices.length;
  }
  next = closeRound(next, entries.map((e) => e.turn));
  return { state: next, added };
}

const cityCache = new Map(); // turn -> { version, data }

export function buildCityPayload(model, state, entry) {
  const later = state.log.filter((e) => e.turn > entry.turn).map((e) => model.decisionsById[e.decisionId].title);
  return {
    decisio: decisionInfo(model, model.decisionsById[entry.decisionId]),
    zona: zoneInfo(model, entry.zoneId),
    ciutat: Math.round(entry.cityDelta),
    afectats: topProfiles(model, entry, 6),
    veus: entry.voices.map((v) => `${v.pid}: ${v.txt}`),
    posteriors: later,
  };
}

function localCity(model, entry) {
  const zone = model.zonesById[entry.zoneId];
  const [pos, neg] = [
    [...entry.samples].sort((a, b) => b.delta - a.delta)[0],
    [...entry.samples].sort((a, b) => a.delta - b.delta)[0],
  ].map((s) => model.profiles.find((p) => p.id === s.pid).short);
  return [
    `Al voltant de ${zone.landmark} encara se'n parla.`,
    `Els perfils ${pos} n'estan més contents; els ${neg}, menys.`,
    `${entry.voices.length} veus recollides fins ara.`,
  ];
}

// Called only when the user opens the panel. Cached until the decision gets new feedback.
export async function cityTalk({ model, state, entry, offline = false, post = postJson }) {
  const hit = cityCache.get(entry.turn);
  if (hit && hit.version === entry.feedbackVersion) return hit.data;
  const ai = offline ? null : await post('/api/city', buildCityPayload(model, state, entry), { timeoutMs: DEBATE_TIMEOUT_MS });
  const lines = Array.isArray(ai?.c) ? ai.c.filter((t) => typeof t === 'string' && t.trim()).slice(0, 4).map((t) => trimWords(t)) : [];
  const data = lines.length ? { source: 'ai', lines } : { source: 'fallback', lines: localCity(model, entry) };
  if (data.source === 'ai') cityCache.set(entry.turn, { version: entry.feedbackVersion, data });
  return data;
}
