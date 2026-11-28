// Plan v2 point 6: live debate. The player sides with A, with B, or mediates;
// the choice applies deterministic satisfaction deltas. AI only writes the reaction text.
import { PROFILE_IDS, SAT_MIN, SAT_MAX } from './model.js';
import { clamp } from './sample.js';
import { zoneOverall } from './state.js';

export const DEBATE_CHOICES = ['a', 'b', 'mediate'];

// Deltas: winner, loser, allies of winner (same delta sign), allies of loser.
export const DEBATE_EFFECT = {
  side: { winner: 15, loser: -20, winnerAllies: 4, loserAllies: -6 },
  mediate: { a: 6, b: 6, others: -2 },
};

// Returns {pid: delta} for the chosen option, based on lastResult.polarization.
export function debateDeltas(lastResult, choice) {
  if (!DEBATE_CHOICES.includes(choice)) throw new Error(`Unknown debate choice ${choice}`);
  const { maxProfile: a, minProfile: b } = lastResult.polarization;
  const sign = Object.fromEntries(lastResult.samples.map((s) => [s.pid, Math.sign(s.delta)]));
  const out = Object.fromEntries(PROFILE_IDS.map((p) => [p, 0]));

  if (choice === 'mediate') {
    const m = DEBATE_EFFECT.mediate;
    for (const p of PROFILE_IDS) out[p] = m.others;
    out[a] = m.a;
    out[b] = m.b;
    return out;
  }
  const s = DEBATE_EFFECT.side;
  const [win, lose] = choice === 'a' ? [a, b] : [b, a];
  for (const p of PROFILE_IDS) {
    if (p === win || p === lose || !sign[p]) continue;
    if (sign[p] === sign[win]) out[p] = s.winnerAllies;
    else if (sign[p] === sign[lose]) out[p] = s.loserAllies;
  }
  out[win] = s.winner;
  out[lose] = s.loser;
  return out;
}

// Applies the choice to city-wide profiles and to the played zone. One choice per turn.
export function applyDebateChoice(state, model, choice) {
  const r = state.lastResult;
  if (!r?.polarization?.polarized) throw new Error('No debate for this turn');
  if (r.debate) throw new Error('Debate already decided');
  const deltas = debateDeltas(r, choice);

  const profiles = { ...state.profiles };
  for (const p of PROFILE_IDS) profiles[p] = clamp(profiles[p] + deltas[p], SAT_MIN, SAT_MAX);

  const zone = model.zonesById[r.zoneId];
  const prev = state.zones[r.zoneId];
  const sat = { ...prev.sat };
  for (const p of PROFILE_IDS) sat[p] = clamp(sat[p] + deltas[p], SAT_MIN, SAT_MAX);
  const zones = { ...state.zones, [r.zoneId]: { ...prev, sat, overall: zoneOverall(zone, sat) } };

  return { ...state, profiles, zones, lastResult: { ...r, debate: { choice, deltas } } };
}
