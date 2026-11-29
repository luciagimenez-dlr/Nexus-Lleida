// Citizen draw for a placed decision + "most affected" ranking + fallback phrases.
import { createRng } from './rng.js';

// Deterministic per-turn RNG that does not touch the game RNG sequence.
export function turnRng(state, zoneId, salt = 0) {
  const zoneNum = Number(String(zoneId).replace(/\D/g, '')) || 0;
  return createRng((state.seed * 7919 + (state.turn + 1) * 104729 + zoneNum * 131 + salt) >>> 0);
}

// Weighted draw without replacement of profiles by their share in the zone,
// then one persona of each profile from the pool (generic one if none).
export function drawCitizens(model, zoneId, pool, rng, n = 3) {
  const zone = model.zonesById[zoneId];
  const candidates = model.profiles.map((p) => ({ p, w: zone.profileShare[p.id] ?? 0 })).filter((c) => c.w > 0);
  const out = [];
  while (out.length < n && candidates.length) {
    const total = candidates.reduce((a, c) => a + c.w, 0);
    let u = rng.next() * total;
    let idx = candidates.length - 1;
    for (let i = 0; i < candidates.length; i++) {
      u -= candidates[i].w;
      if (u < 0) { idx = i; break; }
    }
    const { p } = candidates.splice(idx, 1)[0];
    out.push(citizenOf(model, zoneId, pool, p.id, rng));
  }
  return out;
}

// One persona of a profile, preferring neighbours of the zone (generic one if none).
export function citizenOf(model, zoneId, pool, pid, rng) {
  const all = pool.filter((c) => c.pid === pid);
  const local = all.filter((c) => c.zone === zoneId);
  const persons = local.length ? local : all;
  return persons.length ? persons[Math.floor(rng.next() * persons.length)] : genericCitizen(model.profiles.find((p) => p.id === pid));
}

function genericCitizen(p) {
  const m = /^(.*?)\((\d+)\)$/.exec(p.persona) ?? [];
  return { id: `${p.id}-0`, pid: p.id, name: m[1] ?? p.persona, age: Number(m[2]) || null, bio: p.zone, triggers: p.triggers };
}

// Expected |delta| of a profile for a decision: Σ prob·|mid| · S · vol.
export function expectedImpact(model, decision, pid) {
  const i = model.profiles.findIndex((p) => p.id === pid);
  const S = model.tiers[decision.tier].S;
  const branches = model.curves[decision.curve[i]];
  const e = branches.reduce((a, b) => a + b.prob * Math.abs((b.min + b.max) / 2), 0);
  return e * S * model.profiles[i].vol;
}

export function mostAffected(model, decision, citizens, k = 2) {
  return [...citizens]
    .map((c, order) => ({ c, order, score: expectedImpact(model, decision, c.pid) }))
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, k)
    .map((x) => x.c);
}

// Curve tags -> the 9 tags used by data/fallback_phrases.json.
export const PHRASE_TAG = {
  molt_molest: 'molt_molest', molest: 'molest',
  una_mica_molest: 'recel', lleu_molest: 'recel', lleu_molestia: 'recel',
  neutre: 'neutral', indiferent: 'neutral',
  lleu_positiu: 'conforme', poc_positiu: 'conforme', positiu_suau: 'conforme',
  positiu: 'content', molt_positiu: 'molt_content',
  sorpresa_positiva: 'sorpresa_positiva', rebuig_rar: 'rebuig_rar',
};

// Picks a phrase for a tag (per profile when the file is keyed by P1..P12) and
// fills {nom}, {landmark}, {zona}.
export function fallbackPhrase(phrases, tag, vars, rng, pid) {
  const own = pid && phrases[pid];
  const list = own?.[tag]?.length ? own[tag]
    : own?.[PHRASE_TAG[tag]]?.length ? own[PHRASE_TAG[tag]]
    : phrases[tag]?.length ? phrases[tag]
    : phrases[PHRASE_TAG[tag]]?.length ? phrases[PHRASE_TAG[tag]]
    : phrases.default ?? own?.neutral ?? ['...'];
  const tpl = list[Math.floor(rng.next() * list.length)];
  return tpl.replace(/\{(\w+)\}/g, (_, k) => (k === 'landmark' ? String(vars[k] ?? '').split(' / ')[0] : vars[k] ?? ''));
}
