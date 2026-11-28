// Rule 2 (ai_engine_rules): branch sampling and per-profile delta.
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function pickBranch(branches, u) {
  let acc = 0;
  for (const b of branches) {
    acc += b.prob;
    if (u < acc) return b;
  }
  return branches[branches.length - 1];
}

export function sampleDecision(model, decision, rng) {
  const S = model.tiers[decision.tier].S;
  return model.profiles.map((p, i) => {
    const code = decision.curve[i];
    const branch = pickBranch(model.curves[code], rng.next());
    const m = rng.uniform(branch.min, branch.max);
    const delta = clamp(Math.round(m * S * p.vol), -S, S);
    return { pid: p.id, code, tag: branch.tag, m, delta };
  });
}
