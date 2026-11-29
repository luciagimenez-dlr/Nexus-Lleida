// Game state: creation and immutable decision application.
import { PROFILE_IDS, START_SAT, SAT_MIN, SAT_MAX } from './model.js';
import { createRng } from './rng.js';
import { clamp, sampleDecision } from './sample.js';
import { computeZoneImpact } from './zones.js';
import { explainInfluence, unlockedTiers, currentTier } from './influence.js';
import { roleOf } from './role.js';
import { convivencia } from './indicators.js';
import { polarization } from './polarization.js';
import { newLogEntry } from './opinion.js';
import { GAME_CONFIG, MEMORY_SIZE } from './config.js';

export { MEMORY_SIZE };

const startSat = () => Object.fromEntries(PROFILE_IDS.map((p) => [p, START_SAT]));

export function zoneOverall(zone, sat) {
  return PROFILE_IDS.reduce((a, p) => a + sat[p] * zone.profileShare[p], 0);
}

export function cityOverall(model, zones) {
  return model.zones.reduce((a, z) => a + zones[z.id].overall * z.share, 0);
}

export function createState(model, seed = 42, config = {}) {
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
    config: { ...GAME_CONFIG, ...config },
    round: 1,
    roundsDone: 0,
    actionsInRound: 0,
    end: null,
  };
}

// Plan v2 point 11: N rounds, or reaching the win tier (optionally with a city floor).
export function checkEnd(state, model) {
  const c = state.config ?? GAME_CONFIG;
  const city = cityOverall(model, state.zones);
  if (c.loseCityBelow != null && city < c.loseCityBelow) return { result: 'lose', reason: 'city', city };
  if (c.winTier && state.unlocked.includes(c.winTier) && (c.winCityAbove == null || city > c.winCityAbove)) {
    return { result: 'win', reason: 'tier', city };
  }
  if (c.maxRounds != null && state.roundsDone >= c.maxRounds) return { result: 'end', reason: 'rounds', city };
  return null;
}

export function actionsLeft(state) {
  const c = state.config ?? GAME_CONFIG;
  return Math.max(0, c.actionsPerRound - (state.actionsInRound ?? 0));
}

export function endRound(state, model) {
  const next = { ...state, round: state.round + 1, roundsDone: state.roundsDone + 1, actionsInRound: 0 };
  return { ...next, end: checkEnd(next, model) };
}

// opts.situation: a situation event offers its own options, so tier and reuse don't block them.
export function canPlay(state, decision, opts = {}) {
  if (!decision) return { ok: false, reason: 'unknown_decision' };
  if (state.end) return { ok: false, reason: 'game_over' };
  if (state.config && !state.config.autoEndRound && actionsLeft(state) === 0) return { ok: false, reason: 'round_limit' };
  if (opts.situation) return { ok: true };
  if (state.used.includes(decision.id)) return { ok: false, reason: 'already_used' };
  if (!state.unlocked.includes(decision.tier)) return { ok: false, reason: 'tier_locked' };
  return { ok: true };
}

// opts.paramValue: slider value for decision.param; opts.situation: see canPlay.
// opts.label: title the player saw (situation options); opts.role: 'vei' | 'govern'.
export function applyDecision(state, model, decisionId, zoneId, overrides = {}, opts = {}) {
  const decision = model.decisionsById[decisionId];
  const check = canPlay(state, decision, opts);
  if (!check.ok) throw new Error(`Cannot play ${decisionId}: ${check.reason}`);
  if (!model.zonesById[zoneId]) throw new Error(`Unknown zone ${zoneId}`);

  const rng = createRng(state.rngState);
  const samples = sampleDecision(model, decision, rng, overrides, opts);
  const deltas = samples.map((s) => s.delta);
  const impact = computeZoneImpact(model, decision, samples, zoneId, state.zones);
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
      { turn, id: decision.id, sector: decision.sector, target: zoneId, delta: Math.round(zi.overall), tags },
    ].slice(-MEMORY_SIZE);
    zones[z.id] = { sat, overall: zoneOverall(z, sat), memory };
  }

  const influenceInfo = explainInfluence(model, decision.tier, deltas, state.influence);
  const gain = influenceInfo.gain;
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
    influence: influenceInfo,
    paramValue: decision.param ? (opts.paramValue ?? decision.param.default) : null,
    newlyUnlocked,
    polarization: polarization(samples),
    situation: !!opts.situation,
    ...(opts.label && { label: opts.label }),
    role: opts.role ?? roleOf(model, state),
    convivencia: convivencia(profiles) - convivencia(state.profiles),
  };

  const next = {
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
    actionsInRound: (state.actionsInRound ?? 0) + 1,
  };
  if (next.config?.autoEndRound && actionsLeft(next) === 0) return endRound(next, model);
  return { ...next, end: checkEnd(next, model) };
}
