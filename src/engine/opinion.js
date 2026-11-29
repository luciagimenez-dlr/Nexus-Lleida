// Decision log, opinion rounds and the 30% adjustment cap.
import { PROFILE_IDS, SAT_MIN, SAT_MAX } from './model.js';
import { clamp } from './sample.js';
import { ZONE_DELTA_LIMIT } from './zones.js';

export const ADJUST_CAP = 0.3; // max cumulative adjustment, as a share of |original delta|
export const VOICE_WEIGHT = 0.15; // how far one voice pulls toward its branch delta
export const ROUND_EVERY_TURNS = 3;
export const ROUND_EVERY_MS = 60000;
export const MAX_ROUNDS = 3; // opinion rounds per decision
export const MAX_PENDING = 8; // decisions per opinion call
export const MAX_VOICES_PER_ROUND = 2;

// Expected (signed) delta of a profile for a decision: Σ prob·mid · S · vol, clamped ±S.
export function expectedDelta(model, decision, pid) {
  const i = model.profiles.findIndex((p) => p.id === pid);
  const S = model.tiers[decision.tier].S;
  const e = model.curves[decision.curve[i]].reduce((a, b) => a + b.prob * (b.min + b.max) / 2, 0);
  return clamp(Math.round(e * S * model.profiles[i].vol), -S, S);
}

// Delta at the midpoint of one branch for a profile.
export function branchDelta(model, decision, pid, b) {
  const i = model.profiles.findIndex((p) => p.id === pid);
  const S = model.tiers[decision.tier].S;
  const br = model.curves[decision.curve[i]][b];
  return clamp(Math.round(((br.min + br.max) / 2) * S * model.profiles[i].vol), -S, S);
}

export const adjustLimit = (original) => Math.floor(Math.abs(original) * ADJUST_CAP);

// Allowed increment so that |already + inc| never exceeds 30% of |original|.
export function capAdjustment(original, already, requested) {
  const lim = adjustLimit(original);
  return clamp(already + Math.round(requested), -lim, lim) - already;
}

export function newLogEntry(turn, result) {
  return {
    turn,
    decisionId: result.decisionId,
    zoneId: result.zoneId,
    samples: result.samples,
    zoneImpact: result.zoneImpact,
    cityDelta: result.cityDelta,
    influenceGain: result.influenceGain,
    ...(result.label && { label: result.label }),
    role: result.role,
    convivencia: result.convivencia,
    voices: [],
    adjust: Object.fromEntries(PROFILE_IDS.map((p) => [p, 0])),
    rounds: 0,
    lastRoundTurn: turn,
    unread: 0,
    feedbackVersion: 0,
  };
}

export const finalDelta = (entry, pid) => entry.samples.find((s) => s.pid === pid).delta + entry.adjust[pid];

// Zone x profile delta grid, including opinion adjustments: {zoneId: {pid: delta}}.
export function zoneProfileGrid(model, entry) {
  return Object.fromEntries(model.zones.map((z) => {
    const zi = entry.zoneImpact[z.id];
    return [z.id, Object.fromEntries(PROFILE_IDS.map((p) => [p, zi.deltas[p] + zoneScaled(model, entry, z, p, entry.adjust[p])]))];
  }));
}

// Zone overall delta including opinion adjustments.
export function zoneHeat(model, entry) {
  const grid = zoneProfileGrid(model, entry);
  return Object.fromEntries(model.zones.map((z) => {
    let sum = 0;
    for (const p of PROFILE_IDS) sum += grid[z.id][p] * z.profileShare[p];
    return [z.id, sum];
  }));
}

function zoneScaled(model, entry, zone, pid, inc) {
  const sector = model.decisionsById[entry.decisionId].sector;
  const f = (zone.boosts[sector] ?? 1.0) * entry.zoneImpact[zone.id].factor;
  return clamp(Math.round(inc * f), -ZONE_DELTA_LIMIT, ZONE_DELTA_LIMIT);
}

// Pending = there are later decisions since its last round and rounds left.
export function pendingEntries(state) {
  return (state.log ?? [])
    .filter((e) => e.rounds < MAX_ROUNDS && e.lastRoundTurn < state.turn)
    .slice(-MAX_PENDING);
}

export function shouldRunRound({ turn, lastRoundTurn, msSinceLastRound, pending }) {
  if (!pending) return false;
  return turn - lastRoundTurn >= ROUND_EVERY_TURNS || msSinceLastRound >= ROUND_EVERY_MS;
}

const sameZoneScale = (st, model, entry, pid, inc) => {
  const zones = {};
  for (const z of model.zones) {
    const zd = zoneScaled(model, entry, z, pid, inc);
    const sat = { ...st.zones[z.id].sat, [pid]: clamp(st.zones[z.id].sat[pid] + zd, SAT_MIN, SAT_MAX) };
    zones[z.id] = { ...st.zones[z.id], sat, overall: PROFILE_IDS.reduce((a, p) => a + sat[p] * z.profileShare[p], 0) };
  }
  return zones;
};

// voices: [{pid, b, txt}] for the decision played on entryTurn. Returns a new state.
// Influence is not touched; each voice's increment is capped cumulatively.
export function applyOpinion(state, model, entryTurn, voices, round = 1) {
  const idx = state.log.findIndex((e) => e.turn === entryTurn);
  if (idx < 0) return state;
  const entry = state.log[idx];
  const decision = model.decisionsById[entry.decisionId];
  const adjust = { ...entry.adjust };
  let next = { ...state };
  const added = [];
  for (const v of voices.slice(0, MAX_VOICES_PER_ROUND)) {
    const original = entry.samples.find((s) => s.pid === v.pid).delta;
    const requested = (branchDelta(model, decision, v.pid, v.b) - original) * VOICE_WEIGHT;
    const inc = capAdjustment(original, adjust[v.pid], requested);
    adjust[v.pid] += inc;
    if (inc) {
      next = {
        ...next,
        profiles: { ...next.profiles, [v.pid]: clamp(next.profiles[v.pid] + inc, SAT_MIN, SAT_MAX) },
        zones: sameZoneScale(next, model, entry, v.pid, inc),
      };
    }
    added.push({ ...v, adj: inc, round, tag: model.curves[decision.curve[model.profiles.findIndex((p) => p.id === v.pid)]][v.b].tag });
  }
  const log = [...state.log];
  log[idx] = {
    ...entry,
    adjust,
    voices: [...entry.voices, ...added],
    rounds: entry.rounds + 1,
    lastRoundTurn: state.turn,
    unread: entry.unread + added.length,
    feedbackVersion: entry.feedbackVersion + 1,
  };
  return { ...next, log };
}

// Initial street voices from the turn itself (no adjustment, already read).
export function addTurnVoices(state, entryTurn, voices) {
  const log = (state.log ?? []).map((e) => (e.turn === entryTurn ? { ...e, voices: [...e.voices, ...voices.map((v) => ({ ...v, adj: 0, round: 0 }))] } : e));
  return { ...state, log };
}

export function markRead(state, entryTurn) {
  return { ...state, log: state.log.map((e) => (e.turn === entryTurn ? { ...e, unread: 0 } : e)) };
}

export const unreadTotal = (state) => (state.log ?? []).reduce((a, e) => a + e.unread, 0);

// Closes the pending window for entries the AI did not answer, so they are retried later only if new decisions arrive.
export function closeRound(state, entryTurns) {
  return { ...state, log: state.log.map((e) => (entryTurns.includes(e.turn) ? { ...e, lastRoundTurn: state.turn } : e)) };
}
