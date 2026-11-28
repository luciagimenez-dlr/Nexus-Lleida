// Builds the left-panel catalog: every decision grouped by theme (or sector),
// each flagged playable or blocked (with the reason) via the engine's canPlay.
import { canPlay } from '../engine/state.js';

// Data names are Title Case; the UI is sentence case (place names kept).
const KEEP = new Set(['Lleida']);
export const sectorName = (model, id) => (model.sectors[id]?.n ?? id)
  .split(' ').map((w, i) => (i === 0 || KEEP.has(w) ? w : w.toLowerCase())).join(' ');

// "gent-gran" -> "Gent gran".
export const themeName = (t) => {
  const s = String(t).replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// Single list across all tiers, grouped only by theme (falls back to the sector
// name when a decision has no theme). opts.tier filters to one tier.
export function themeCatalog(model, state, { themes = {}, tier = null } = {}) {
  const rank = Object.fromEntries(model.tierOrder.map((t, i) => [t, i]));
  const groups = new Map();
  for (const d of model.decisions) {
    if (tier && d.tier !== tier) continue;
    const name = themes[d.id] ? themeName(themes[d.id]) : sectorName(model, d.sector);
    const check = canPlay(state, d);
    if (!groups.has(name)) groups.set(name, { name, items: [] });
    groups.get(name).items.push({ decision: d, blocked: check.ok ? null : check.reason });
  }
  for (const g of groups.values()) {
    g.items.sort((a, b) => rank[a.decision.tier] - rank[b.decision.tier]
      || a.decision.id.localeCompare(b.decision.id, 'en', { numeric: true }));
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'ca'));
}

// Catalan text for a blocked decision.
export function blockedText(model, state, decision, reason) {
  if (reason === 'tier_locked') {
    return `Es desbloqueja a ${decision.tier} · ${model.tiers[decision.tier].unlock} d'influència`;
  }
  if (reason === 'already_used') return 'Ja aplicada';
  if (reason === 'round_limit') return 'Sense accions aquesta ronda';
  if (reason === 'game_over') return 'Partida acabada';
  return 'No disponible';
}

export function paramInfo(param) {
  if (!param) return null;
  const label = param.label ?? param.name ?? 'Valor';
  return { label, unit: param.unit ?? '', min: param.min, max: param.max, step: param.step ?? 1, default: param.default };
}
