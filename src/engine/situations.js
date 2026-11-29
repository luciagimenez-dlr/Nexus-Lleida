// Situation events: the first one opens the game, then one every SITUATION_EVERY
// turns, picked at random (seeded) among the ones not played yet. The options
// depend on the player's role (see role.js).
import { createRng } from './rng.js';
import { roleOf } from './role.js';

export const SITUATION_EVERY = 3;

export const situationsDone = (state) => state.situations?.done ?? [];

// Same state -> same pick (seed + how many have been played).
export function nextSituation(list, state) {
  const done = situationsDone(state);
  const left = list.filter((s) => !done.includes(s.id));
  if (!left.length) return null;
  const rng = createRng(((state.seed ?? 0) * 31 + done.length * 7919) >>> 0);
  return left[Math.floor(rng.next() * left.length)];
}

// Due at turn 0 and then every SITUATION_EVERY turns since the last one played.
export function situationDue(list, state) {
  if (state.end || !nextSituation(list, state)) return false;
  const last = state.situations?.lastTurn;
  if (last == null) return true;
  return state.turn - last >= SITUATION_EVERY;
}

// Options for the player's current role: [{ id, label, role }].
export function situationOptions(model, state, situation) {
  const role = roleOf(model, state);
  return situation.options[role].map((o) => ({ id: o.id, label: o.txt ?? model.decisionsById[o.id].title, role }));
}

// Marks a situation as answered on the turn it was played.
export function markSituation(state, id) {
  return { ...state, situations: { done: [...situationsDone(state), id], lastTurn: state.turn } };
}
