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

// overrides: { [pid]: branchIndex } chosen by the AI. The uniform draw is always
// consumed so the RNG sequence stays the same with or without overrides.
export function sampleDecision(model, decision, rng, overrides = {}) {
  const S = model.tiers[decision.tier].S;
  return model.profiles.map((p, i) => {
    const code = decision.curve[i];
    const branches = model.curves[code];
    const u = rng.next();
    const forced = branches[overrides[p.id]];
    const branch = forced ?? pickBranch(branches, u);
    const m = rng.uniform(branch.min, branch.max);
    const delta = clamp(Math.round(m * S * p.vol), -S, S);
    return { pid: p.id, code, branch: branches.indexOf(branch), tag: branch.tag, m, delta, ai: !!forced };
  });
}
