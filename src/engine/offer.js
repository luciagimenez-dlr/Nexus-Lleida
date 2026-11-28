// Picks the decisions offered to the player each turn.
import { createRng } from './rng.js';

export const OFFER_SIZE = 3;
export const CIVIC_TIER = 'C1';

function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Deterministic per (seed, turn); does not consume the game RNG.
// Offers decisions of the current tier, always including at least one civic (C1) one.
export function offerDecisions(model, state, size = OFFER_SIZE) {
  const rng = createRng((state.seed * 1000003 + state.turn * 7919) >>> 0);
  const available = model.decisions.filter((d) => !state.used.includes(d.id));
  const civic = shuffle(available.filter((d) => d.tier === CIVIC_TIER), rng);
  const current = shuffle(available.filter((d) => d.tier === state.tier && d.tier !== CIVIC_TIER), rng);

  const offer = [];
  if (civic.length) offer.push(civic.shift());
  const pool = [...current, ...civic];
  while (offer.length < size && pool.length) offer.push(pool.shift());
  return offer;
}
