// Situation events (plan v3, phase B): the first one opens the game, then one
// every SITUATION_EVERY turns, in curated order, never repeated.
export const SITUATION_EVERY = 3;

export const situationsDone = (state) => state.situations?.done ?? [];

export function nextSituation(list, state) {
  const done = situationsDone(state);
  return list.find((s) => !done.includes(s.id)) ?? null;
}

// Due at turn 0 and then every SITUATION_EVERY turns since the last one played.
export function situationDue(list, state) {
  if (state.end || !nextSituation(list, state)) return false;
  const last = state.situations?.lastTurn;
  if (last == null) return true;
  return state.turn - last >= SITUATION_EVERY;
}

// Marks a situation as answered on the turn it was played.
export function markSituation(state, id) {
  return { ...state, situations: { done: [...situationsDone(state), id], lastTurn: state.turn } };
}
