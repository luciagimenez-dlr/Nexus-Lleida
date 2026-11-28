// Builds the left-panel catalog: every decision of a tier grouped by sector,
// each flagged playable or blocked (with the reason) via the engine's canPlay.
import { canPlay } from '../engine/state.js';

// Data names are Title Case; the UI is sentence case (place names kept).
const KEEP = new Set(['Lleida']);
export const sectorName = (model, id) => (model.sectors[id]?.n ?? id)
  .split(' ').map((w, i) => (i === 0 || KEEP.has(w) ? w : w.toLowerCase())).join(' ');

export function tierCatalog(model, state, tier) {
  const groups = new Map();
  for (const d of model.decisions) {
    if (d.tier !== tier) continue;
    const check = canPlay(state, d);
    const blocked = check.ok ? null : check.reason;
    if (!groups.has(d.sector)) groups.set(d.sector, { sector: d.sector, name: sectorName(model, d.sector), items: [] });
    groups.get(d.sector).items.push({ decision: d, blocked });
  }
  return [...groups.values()].sort((a, b) => a.sector.localeCompare(b.sector, 'en', { numeric: true }));
}

// Catalan text for a blocked decision.
export function blockedText(model, state, decision, reason) {
  if (reason === 'tier_locked') {
    const at = model.tiers[decision.tier].unlock;
    return `Cal ${at} d'influència (et falten ${Math.max(0, at - state.influence)})`;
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
