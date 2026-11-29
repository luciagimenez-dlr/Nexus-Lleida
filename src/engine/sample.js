// Rule 2 (ai_engine_rules): branch sampling and per-profile delta, scaled by
// exposure (unaffected groups do not react) and by the decision's numeric param.
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const PARAM_RATIO_MIN = 0;
export const PARAM_RATIO_MAX = 2;
// Fraction of the middle branch's mass moved to the extremes per unit of (ratio - 1).
export const PARAM_SHIFT = 0.25;
export const PARAM_SHIFT_MAX = 0.5;

export function pickBranch(branches, u) {
  let acc = 0;
  for (const b of branches) {
    acc += b.prob;
    if (u < acc) return b;
  }
  return branches[branches.length - 1];
}

// value/default for the decision's param (1 when it has none), clamped.
export function paramRatio(decision, value) {
  const p = decision?.param;
  if (!p) return 1;
  const v = clamp(Number(value ?? p.default), p.min, p.max);
  const raw = p.default > 0 ? v / p.default : 1 + (v - p.default) / Math.max(1, p.max - p.min);
  return clamp(raw, PARAM_RATIO_MIN, PARAM_RATIO_MAX);
}

// A stronger param polarizes (middle branch -> extremes); a weaker one calms
// (extremes -> middle). Total probability is preserved.
export function shiftBranches(branches, ratio) {
  if (ratio === 1 || branches.length !== 3) return branches;
  const t = clamp((ratio - 1) * PARAM_SHIFT, -PARAM_SHIFT_MAX, PARAM_SHIFT_MAX);
  const [lo, mid, hi] = branches;
  if (t > 0) {
    const moved = mid.prob * t;
    return [{ ...lo, prob: lo.prob + moved / 2 }, { ...mid, prob: mid.prob - moved }, { ...hi, prob: hi.prob + moved / 2 }];
  }
  const fromLo = lo.prob * -t;
  const fromHi = hi.prob * -t;
  return [{ ...lo, prob: lo.prob - fromLo }, { ...mid, prob: mid.prob + fromLo + fromHi }, { ...hi, prob: hi.prob - fromHi }];
}

// Rule 2: with an exposure map, a missing profile is unaffected (0).
export const exposureOf = (decision, pid) => (decision.exposure ? decision.exposure[pid] ?? 0 : 1);

// overrides: { [pid]: branchIndex } chosen by the AI. The uniform draws are always
// consumed so the RNG sequence stays the same with or without overrides/exposure.
// opts.paramValue: slider value for decision.param (defaults to param.default).
export function sampleDecision(model, decision, rng, overrides = {}, opts = {}) {
  const ratio = paramRatio(decision, opts.paramValue);
  const S = model.tiers[decision.tier].S * ratio;
  const limit = Math.round(S);
  return model.profiles.map((p, i) => {
    const code = decision.curve[i];
    const original = model.curves[code];
    const branches = shiftBranches(original, ratio);
    const u = rng.next();
    const forced = branches[overrides[p.id]];
    const branch = forced ?? pickBranch(branches, u);
    const m = rng.uniform(branch.min, branch.max);
    const exposure = exposureOf(decision, p.id);
    const delta = clamp(Math.round(m * S * p.vol * exposure), -limit, limit) || 0;
    return {
      pid: p.id, code, branch: branches.indexOf(branch), tag: branch.tag, m, delta,
      ai: !!forced, exposure, affected: exposure > 0, paramRatio: ratio,
    };
  });
}
