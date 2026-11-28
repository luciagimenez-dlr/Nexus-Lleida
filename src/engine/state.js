// Game state: creation and immutable decision application.
import { PROFILE_IDS, START_SAT, SAT_MIN, SAT_MAX } from './model.js';
import { createRng } from './rng.js';
import { clamp, sampleDecision } from './sample.js';
import { computeZoneImpact } from './zones.js';
import { influenceGain, unlockedTiers, currentTier } from './influence.js';
import { polarization } from './polarization.js';
import { newLogEntry } from './opinion.js';

export const MEMORY_SIZE = 5;

const startSat = () => Object.fromEntries(PROFILE_IDS.map((p) => [p, START_SAT]));

export function zoneOverall(zone, sat) {
  return PROFILE_IDS.reduce((a, p) => a + sat[p] * zone.profileShare[p], 0);
}

export function createState(model, seed = 42) {
  const zones = {};
  for (const z of model.zones) {
    const sat = startSat();
    zones[z.id] = { sat, overall: zoneOverall(z, sat), memory: [] };
  }
  return {
    turn: 0,
    seed,
    rngState: createRng(seed).getState(),
    influence: 0,
    tier: currentTier(model, 0),
    unlocked: unlockedTiers(model, 0),
    profiles: startSat(),
    zones,
    used: [],
    log: [],
    lastResult: null,
  };
}

export function canPlay(state, decision) {
  if (!decision) return { ok: false, reason: 'unknown_decision' };
  if (state.used.includes(decision.id)) return { ok: false, reason: 'already_used' };
  if (!state.unlocked.includes(decision.tier)) return { ok: false, reason: 'tier_locked' };
  return { ok: true };
}

export function applyDecision(state, model, decisionId, zoneId, overrides = {}) {
  const decision = model.decisionsById[decisionId];
  const check = canPlay(state, decision);
  if (!check.ok) throw new Error(`Cannot play ${decisionId}: ${check.reason}`);
  if (!model.zonesById[zoneId]) throw new Error(`Unknown zone ${zoneId}`);

  const rng = createRng(state.rngState);
  const samples = sampleDecision(model, decision, rng, overrides);
  const deltas = samples.map((s) => s.delta);
  const impact = computeZoneImpact(model, decision, samples, zoneId);
  const turn = state.turn + 1;

  const profiles = { ...state.profiles };
  for (const s of samples) profiles[s.pid] = clamp(profiles[s.pid] + s.delta, SAT_MIN, SAT_MAX);

  const tags = Object.fromEntries(samples.map((s) => [s.pid, s.tag]));
  const zones = {};
  for (const z of model.zones) {
    const prev = state.zones[z.id];
    const zi = impact.zones[z.id];
    const sat = { ...prev.sat };
    for (const p of PROFILE_IDS) sat[p] = clamp(sat[p] + zi.deltas[p], SAT_MIN, SAT_MAX);
    const memory = [
      ...prev.memory,
      { turn, id: decision.id, sector: decision.sector, delta: Math.round(zi.overall), tags },
    ].slice(-MEMORY_SIZE);
    zones[z.id] = { sat, overall: zoneOverall(z, sat), memory };
  }

  const gain = influenceGain(model, decision.tier, deltas);
  const influence = state.influence + gain;
  const unlocked = unlockedTiers(model, influence);
  const newlyUnlocked = unlocked.filter((t) => !state.unlocked.includes(t));

  const lastResult = {
    decisionId: decision.id,
    zoneId,
    samples,
    zoneImpact: impact.zones,
    cityDelta: impact.city,
    influenceGain: gain,
    newlyUnlocked,
    polarization: polarization(samples),
  };

  return {
    ...state,
    turn,
    rngState: rng.getState(),
    influence,
    tier: currentTier(model, influence),
    unlocked,
    profiles,
    zones,
    used: [...state.used, decision.id],
    log: [...(state.log ?? []), newLogEntry(turn, lastResult)],
    lastResult,
  };
}
