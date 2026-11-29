// "Per què?" per group (plan v3, phase A): verdict in the challenge's words,
// the engine factors behind the number, the need touched and a short reason.
// The AI may supply {n, why}; everything else is computed here.
import { finalDelta } from './opinion.js';

export const STRONG = 0.3; // share of S that makes a verdict "strong"
export const SURPRISE_PROB = 0.2; // branches below this probability are "unexpected"

export const VERDICT_TEXT = {
  molt_satisfet: 'Satisfet',
  satisfet: 'Parcialment satisfet',
  indiferent: 'Indiferent',
  perjudicat: 'Una mica perjudicat',
  molt_perjudicat: 'Perjudicat',
  no_afectat: 'No l\'afecta',
};

export function verdictOf(delta, S, affected = true) {
  if (!affected) return 'no_afectat';
  if (delta >= STRONG * S) return 'molt_satisfet';
  if (delta > 0) return 'satisfet';
  if (delta === 0) return 'indiferent';
  if (delta <= -STRONG * S) return 'molt_perjudicat';
  return 'perjudicat';
}

// "Bancs,ombra,silenci" -> ['Bancs', 'ombra', 'silenci']
export const needsOf = (profile) => String(profile?.triggers ?? '').split(',').map((t) => t.trim()).filter(Boolean);

const words = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .split(/[^a-z0-9]+/).filter((w) => w.length >= 3);

// Index of the need that best overlaps the decision title (5-letter stems); -1 if none,
// so the view never claims a need the decision does not mention.
export function guessNeed(profile, decision) {
  const title = words(decision?.title ?? '').map((w) => w.slice(0, 5));
  let best = -1, score = 0;
  needsOf(profile).forEach((n, i) => {
    const s = words(n).filter((w) => title.includes(w.slice(0, 5))).length;
    if (s > score) { best = i; score = s; }
  });
  return best;
}

const fmt = (x) => String(Math.round(x * 100) / 100).replace('.', ',');

// Engine factors that shaped this group's result, as short Catalan sentences.
export function factorsOf(model, entry, sample) {
  const d = model.decisionsById[entry.decisionId];
  const zone = model.zonesById[entry.zoneId];
  const out = [];
  if (sample.exposure < 1) out.push({ kind: 'exposure', value: sample.exposure, text: `Li toca en part (${Math.round(sample.exposure * 100)} %)` });
  else out.push({ kind: 'exposure', value: 1, text: 'Li toca de ple' });
  const boost = zone.boosts[d.sector] ?? 1;
  if (boost !== 1) {
    out.push({ kind: 'zone', value: boost, text: `A ${zone.name.split(',')[0]} aquest tema pesa ${boost > 1 ? 'més' : 'menys'} (×${fmt(boost)})` });
  }
  const moment = entry.zoneImpact?.[entry.zoneId]?.moment;
  if (moment?.repeats) out.push({ kind: 'fatigue', value: moment.fatigue, text: `${moment.repeats + 1}a vegada aquí: cansament (×${fmt(moment.fatigue)})` });
  if (moment?.crisis) out.push({ kind: 'crisis', value: moment.amp, text: `Zona en crisi: tot s'amplifica (×${fmt(moment.amp)})` });
  if (sample.paramRatio != null && sample.paramRatio !== 1) {
    out.push({ kind: 'param', value: sample.paramRatio, text: `Intensitat triada ×${fmt(sample.paramRatio)}` });
  }
  return out;
}

// Minority branch -> "1 de cada N ho viu així".
export function surpriseOf(model, sample) {
  const br = model.curves[sample.code]?.[sample.branch];
  if (!br || br.prob >= SURPRISE_PROB) return null;
  return { prob: br.prob, text: `Reacció poc habitual: només 1 de cada ${Math.round(1 / br.prob)} ho viu així` };
}

// Reaction tag (curve branch) -> how the group takes it, for the offline reason.
const TAG_TEXT = {
  molt_molest: 'ho rep molt malament', molest: 'ho rep malament', una_mica_molest: 'ho mira amb recel',
  lleu_molest: 'ho mira amb recel', neutre: 'ni fu ni fa', indiferent: 'ni fu ni fa', lleu_positiu: 'ho veu amb bons ulls',
  positiu: 'ho celebra', molt_positiu: 'ho celebra molt', sorpresa_positiva: 'contra el que s\'esperava, ho veu bé',
  rebuig_rar: 'contra el que s\'esperava, ho rebutja',
};

export function fallbackWhy(verdict, need, tag) {
  if (verdict === 'no_afectat') return '';
  const how = TAG_TEXT[tag] ?? (verdict.includes('satisfet') ? 'ho veu bé' : verdict === 'indiferent' ? 'ni fu ni fa' : 'ho rep malament');
  const cap = how[0].toUpperCase() + how.slice(1);
  return need ? `${cap}: la mesura toca de prop «${need}».` : `${cap}.`;
}

// Rows for every group, affected first, from most satisfied to most harmed.
// entry.why: { [pid]: { n, why, ai } } set by the turn (AI or fallback).
export function explainGroups(model, entry) {
  const d = model.decisionsById[entry.decisionId];
  const S = model.tiers[d.tier].S;
  return entry.samples.map((s) => {
    const p = model.profiles.find((x) => x.id === s.pid);
    const needs = needsOf(p);
    const affected = s.affected !== false;
    const delta = finalDelta(entry, s.pid);
    const verdict = verdictOf(delta, S, affected);
    const given = entry.why?.[s.pid];
    const n = Number.isInteger(given?.n) && given.n >= 0 && given.n < needs.length ? given.n : guessNeed(p, d);
    const need = n >= 0 ? needs[n] : '';
    return {
      pid: s.pid, affected, delta, adj: entry.adjust?.[s.pid] ?? 0, verdict, verdictText: VERDICT_TEXT[verdict],
      need, why: given?.why || fallbackWhy(verdict, need, s.tag), ai: !!given?.ai,
      factors: affected ? factorsOf(model, entry, s) : [], surprise: affected ? surpriseOf(model, s) : null,
    };
  }).sort((a, b) => (b.affected - a.affected) || (b.delta - a.delta) || a.pid.localeCompare(b.pid, 'en', { numeric: true }));
}

// Stores the per-group reasons on a log entry.
export function attachWhy(state, turn, why) {
  return { ...state, log: state.log.map((e) => (e.turn === turn ? { ...e, why: { ...(e.why ?? {}), ...why } } : e)) };
}
