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

// Plan v2 point 13: the influence rule as written in meta.ai_engine_rules.
export function influenceRule(model) {
  return (model.rules ?? []).find((r) => /influence/i.test(r)) ?? null;
}

// Parses "Influence = round(sum(|Delta_i|)/12 * ...). Unlock C2@250, G3@750, G4@1500."
export function parseInfluenceRule(text) {
  if (!text) return null;
  const div = text.match(/\)\s*\/\s*(\d+)/);
  const unlocks = Object.fromEntries([...text.matchAll(/\b([A-Z]\d)@(\d+)/g)].map(([, t, v]) => [t, Number(v)]));
  return { divisor: div ? Number(div[1]) : null, unlocks };
}

// Breakdown of one influence gain for the HUD tooltip. Numbers come from the
// engine; the rule text is quoted from the data file.
export function explainInfluence(model, tier, deltas, before = 0) {
  const n = deltas.length;
  const sumAbs = deltas.reduce((a, d) => a + Math.abs(d), 0);
  const mult = model.tiers[tier].inf_mult;
  const gain = influenceGain(model, tier, deltas);
  const after = before + gain;
  const nextTier = model.tierOrder.find((t) => model.tiers[t].unlock > after) ?? null;
  const parsed = parseInfluenceRule(influenceRule(model));
  return {
    rule: influenceRule(model),
    tier,
    sumAbs,
    n,
    mean: n ? sumAbs / n : 0,
    mult,
    gain,
    before,
    after,
    formula: `round(${sumAbs} / ${n} × ${mult}) = ${gain}`,
    text: `Influència = arrodonir(suma de |canvis| / ${n} perfils × ${mult} del nivell ${tier}) = ${gain}`,
    unlocked: unlockedTiers(model, after).filter((t) => !unlockedTiers(model, before).includes(t)),
    next: nextTier ? { tier: nextTier, at: model.tiers[nextTier].unlock, missing: model.tiers[nextTier].unlock - after } : null,
    ruleMatchesData: parsed
      ? Object.entries(parsed.unlocks).every(([t, v]) => model.tiers[t]?.unlock === v)
      : null,
  };
}
