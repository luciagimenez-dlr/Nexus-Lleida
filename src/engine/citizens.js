// Citizen personas, expected impact per profile and offline fallback phrases.
import { createRng } from './rng.js';

// Deterministic per-turn RNG that does not touch the game RNG sequence.
export function turnRng(state, zoneId, salt = 0) {
  const zoneNum = Number(String(zoneId).replace(/\D/g, '')) || 0;
  return createRng((state.seed * 7919 + (state.turn + 1) * 104729 + zoneNum * 131 + salt) >>> 0);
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
