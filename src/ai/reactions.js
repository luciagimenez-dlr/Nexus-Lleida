// Turn orchestration: affected groups → AI picks branch + need + reason → engine
// applies the branches → 3 bubbles (most for, most against, one in between).
// Any AI failure falls back to the pure engine + fallback phrases/reasons.
import { applyDecision } from '../engine/state.js';
import { addTurnVoices } from '../engine/opinion.js';
import { turnRng, citizenOf, expectedImpact, fallbackPhrase } from '../engine/citizens.js';
import { exposureOf } from '../engine/sample.js';
import { needsOf, attachWhy } from '../engine/why.js';
import { buildReactionPayload } from './payload.js';
import { postJson } from './client.js';
import { trimWords } from './text.js';
import { roleOf } from '../engine/role.js';

const MAX_WORDS = 20;
// Every affected group (up to 12) gets an AI branch, reason and line: ~3.5 s.
export const AI_GROUPS = 12;
export const REACT_CLIENT_TIMEOUT_MS = 8500; // server budget: 8 s

// Affected groups (exposure > 0), most impacted first.
export function aiGroups(model, decision, k = AI_GROUPS) {
  return model.profiles
    .filter((p) => exposureOf(decision, p.id) > 0)
    .map((p, order) => ({ pid: p.id, order, score: expectedImpact(model, decision, p.id) * exposureOf(decision, p.id) }))
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, k)
    .map((x) => x.pid);
}

// Validates the AI answer against the groups sent.
// Returns { overrides: {pid: b}, texts: {pid: txt}, why: {pid: {n, why, ai}} }.
export function parseAiReactions(ai, model, pids) {
  const overrides = {};
  const texts = {};
  const why = {};
  if (!Array.isArray(ai?.r)) return { overrides, texts, why };
  for (const item of ai.r) {
    const pid = item?.pid;
    if (!pids.includes(pid) || pid in overrides) continue;
    if (!Number.isInteger(item.b) || item.b < 0 || item.b > 2) continue;
    overrides[pid] = item.b;
    if (typeof item.txt === 'string' && item.txt.trim()) texts[pid] = trimWords(item.txt, MAX_WORDS);
    const needs = needsOf(model.profiles.find((p) => p.id === pid));
    const n = Number.isInteger(item.n) && item.n >= 0 && item.n < needs.length ? item.n : null;
    if (typeof item.why === 'string' && item.why.trim()) why[pid] = { n, why: trimWords(item.why, 22), ai: true };
  }
  return { overrides, texts, why };
}

// Three voices: most in favour, most against, and the affected one closest to zero.
export function bubblePids(samples) {
  const aff = samples.filter((s) => s.affected !== false && s.delta !== 0).sort((a, b) => b.delta - a.delta);
  if (aff.length <= 3) return aff.map((s) => s.pid);
  const ends = [aff[0], aff[aff.length - 1]];
  const mid = aff.slice(1, -1).sort((a, b) => Math.abs(a.delta) - Math.abs(b.delta))[0];
  return [ends[0], mid, ends[1]].map((s) => s.pid);
}

export async function playTurn({ model, state, decisionId, zoneId, pool, phrases, offline = false, post = postJson, paramValue, situation = false, label = null, role = null }) {
  const decision = model.decisionsById[decisionId];
  const zone = model.zonesById[zoneId];
  const rng = turnRng(state, zoneId);
  const pids = aiGroups(model, decision);
  const played = { label, role: role ?? roleOf(model, state) };

  const ai = offline ? null : await post('/api/react', buildReactionPayload(model, state, decision, zoneId, pids, paramValue, played), { timeoutMs: REACT_CLIENT_TIMEOUT_MS });
  const { overrides, texts, why } = parseAiReactions(ai, model, pids);

  let next = applyDecision(state, model, decisionId, zoneId, overrides, { paramValue, situation, label, role: played.role });
  const samples = next.lastResult.samples;
  const reactions = bubblePids(samples).map((pid) => {
    const s = samples.find((x) => x.pid === pid);
    const citizen = citizenOf(model, zoneId, pool, pid, rng);
    const fromAi = pid in texts;
    const txt = fromAi ? texts[pid] : fallbackPhrase(phrases, s.tag, { nom: citizen.name, landmark: zone.landmark, zona: zone.name }, rng, pid);
    return { citizen, pid, tag: s.tag, delta: s.delta, txt, source: fromAi ? 'ai' : 'fallback' };
  });
  const voices = reactions.map((r) => ({ pid: r.pid, b: samples.find((x) => x.pid === r.pid).branch, tag: r.tag, txt: r.txt, name: r.citizen.name, ai: r.source === 'ai' }));
  next = attachWhy(addTurnVoices(next, next.turn, voices), next.turn, why);
  return { state: next, reactions };
}
