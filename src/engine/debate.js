// Bloc D: debates are events, not menu actions. They fire on polarization
// (max - min >= POLARIZATION_THRESHOLD) and, optionally, every N turns
// (config.debateEveryNTurns). 2-3 extreme profiles of the played zone argue;
// the player sides with A, with B, or mediates. Deltas are deterministic and
// bounded: never more than DEBATE_CAP of what the original decision did to
// each profile. AI only writes the text.
import { PROFILE_IDS, SAT_MIN, SAT_MAX } from './model.js';
import { clamp } from './sample.js';
import { zoneOverall } from './state.js';

export const DEBATE_CHOICES = ['a', 'b', 'c', 'mediate'];
export const DEBATE_CAP = 0.3;
// A third voice joins when its |delta| is at least this share of the range.
export const THIRD_VOICE_SHARE = 0.3;

// Fractions of |original delta| of each profile (all <= DEBATE_CAP).
export const DEBATE_EFFECT = {
  side: { winner: 0.25, loser: -0.3, winnerAllies: 0.1, loserAllies: -0.1 },
  mediate: { speakers: 0.1, others: -0.05 },
};

export function debateDue(state) {
  const r = state.lastResult;
  if (!r?.polarization || r.debate) return false;
  if (r.polarization.polarized) return true;
  const n = state.config?.debateEveryNTurns;
  return n > 0 && state.turn % n === 0 && r.polarization.range > 0;
}

// {a, b, c?}: most in favour, most against, and the next most extreme voice.
export function debateSides(lastResult) {
  const { maxProfile: a, minProfile: b, range } = lastResult.polarization;
  const rest = lastResult.samples
    .filter((s) => s.pid !== a && s.pid !== b && s.delta !== 0)
    .sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta));
  const third = rest[0];
  return third && Math.abs(third.delta) >= THIRD_VOICE_SHARE * range ? { a, b, c: third.pid } : { a, b };
}

// Caps a debate delta to DEBATE_CAP of the original decision delta.
export function boundDelta(delta, original) {
  const max = Math.trunc(Math.abs(original) * DEBATE_CAP);
  return clamp(delta, -max, max);
}

const scaled = (frac, original) => boundDelta(Math.round(frac * Math.abs(original)), original);

// Choices available for this debate ('c' only when a third voice speaks).
export function debateChoices(lastResult) {
  return debateSides(lastResult).c ? DEBATE_CHOICES : DEBATE_CHOICES.filter((c) => c !== 'c');
}

// Returns {pid: delta} for the chosen option. Backing the third voice makes the
// speaker on the opposite side (a or b) the loser.
export function debateDeltas(lastResult, choice) {
  if (!DEBATE_CHOICES.includes(choice)) throw new Error(`Unknown debate choice ${choice}`);
  const sides = debateSides(lastResult);
  if (choice === 'c' && !sides.c) throw new Error('No third voice in this debate');
  const orig = Object.fromEntries(PROFILE_IDS.map((p) => [p, 0]));
  for (const s of lastResult.samples) orig[s.pid] = s.delta;
  const out = Object.fromEntries(PROFILE_IDS.map((p) => [p, 0]));
  const speakers = Object.values(sides);

  if (choice === 'mediate') {
    const m = DEBATE_EFFECT.mediate;
    for (const p of PROFILE_IDS) out[p] = scaled(speakers.includes(p) ? m.speakers : m.others, orig[p]);
    return out;
  }
  const e = DEBATE_EFFECT.side;
  const [win, lose] = choice === 'a' ? [sides.a, sides.b]
    : choice === 'b' ? [sides.b, sides.a]
      : [sides.c, orig[sides.c] > 0 ? sides.b : sides.a];
  const sign = (p) => Math.sign(orig[p]);
  for (const p of PROFILE_IDS) {
    if (p === win || p === lose || !sign(p)) continue;
    if (sign(p) === sign(win)) out[p] = scaled(e.winnerAllies, orig[p]);
    else if (sign(p) === sign(lose)) out[p] = scaled(e.loserAllies, orig[p]);
  }
  out[win] = scaled(e.winner, orig[win]);
  out[lose] = scaled(e.loser, orig[lose]);
  return out;
}

// Applies the choice to city-wide profiles and to the played zone. One choice per turn.
export function applyDebateChoice(state, model, choice) {
  const r = state.lastResult;
  if (r?.debate) throw new Error('Debate already decided');
  if (!debateDue(state)) throw new Error('No debate for this turn');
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
