// Rule 4 (ai_engine_rules): influence gain and tier unlocks.
export function influenceGain(model, tier, deltas) {
  const sumAbs = deltas.reduce((a, d) => a + Math.abs(d), 0);
  return Math.round((sumAbs / deltas.length) * model.tiers[tier].inf_mult);
}

export function unlockedTiers(model, influence) {
  return model.tierOrder.filter((t) => influence >= model.tiers[t].unlock);
}

export function currentTier(model, influence) {
  const u = unlockedTiers(model, influence);
  return u[u.length - 1];
}
