// Opinion rounds (one /api/opinion call for all pending decisions) and the
// 2-sentence "Què ha passat" explanation (/api/city, cached per feedbackVersion).
import { pendingEntries, applyOpinion, closeRound, MAX_VOICES_PER_ROUND, finalDelta } from '../engine/opinion.js';
import { priorities } from '../engine/summary.js';
import { PROFILE_LABEL } from '../ui/avatars.js';
import { decisionInfo, zoneInfo } from './payload.js';
import { titleOf } from '../engine/role.js';
import { postJson, DEBATE_TIMEOUT_MS } from './client.js';

const MAX_WORDS = 20;
const CITY_MAX_WORDS = 24;
const trimWords = (t, n = MAX_WORDS) => String(t).trim().split(/\s+/).slice(0, n).join(' ');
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
    cronologia: state.log.map((e) => ({ t: e.turn, titol: titleOf(model, e), zona: model.zonesById[e.zoneId].name })),
    pendents: entries.map((e) => ({
      t: e.turn,
      decisio: decisionInfo(model, model.decisionsById[e.decisionId], e),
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

const shortOf = (model, pid) => model.profiles.find((p) => p.id === pid).short;

// Prioritized/forgotten groups come from code; the AI only explains them.
export function buildCityPayload(model, state, entry) {
  const later = state.log.filter((e) => e.turn > entry.turn).map((e) => titleOf(model, e));
  const pr = priorities(model, state.log, entry.turn);
  return {
    decisio: decisionInfo(model, model.decisionsById[entry.decisionId], entry),
    zona: zoneInfo(model, entry.zoneId),
    ciutat: Math.round(entry.cityDelta),
    afectats: topProfiles(model, entry, 6),
    prioritzats: pr.prioritized.map((p) => shortOf(model, p)),
    oblidats: pr.forgotten.map((p) => shortOf(model, p)),
    veus: entry.voices.slice(-6).map((v) => `${v.pid}: ${v.txt}`),
    posteriors: later,
  };
}

function localCity(model, state, entry) {
  const zone = model.zonesById[entry.zoneId];
  const pr = priorities(model, state.log, entry.turn);
  const names = (ids) => ids.map((p) => PROFILE_LABEL[p] ?? shortOf(model, p)).join(' i ');
  return [
    `Al voltant de ${String(zone.landmark).split(' / ')[0]} encara se'n parla.`,
    pr.forgotten.length ? `Fins ara afavoreixes ${names(pr.prioritized) || 'pocs grups'} i deixes enrere ${names(pr.forgotten)}.`
      : `De moment no deixes enrere cap grup.`,
  ];
}

// Called when the decision view opens. Cached per decision until it gets new feedback.
export async function cityTalk({ model, state, entry, offline = false, post = postJson }) {
  const hit = cityCache.get(entry.turn);
  if (hit && hit.version === entry.feedbackVersion) return hit.data;
  const ai = offline ? null : await post('/api/city', buildCityPayload(model, state, entry), { timeoutMs: DEBATE_TIMEOUT_MS });
  const lines = Array.isArray(ai?.c) ? ai.c.filter((t) => typeof t === 'string' && t.trim()).slice(0, 2).map((t) => trimWords(t, CITY_MAX_WORDS)) : [];
  const data = lines.length ? { source: 'ai', lines } : { source: 'fallback', lines: localCity(model, state, entry) };
  if (data.source === 'ai' || offline) cityCache.set(entry.turn, { version: entry.feedbackVersion, data });
  return data;
}
