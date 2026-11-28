// Rule 5 (ai_engine_rules): polarization triggers a debate.
export const POLARIZATION_THRESHOLD = 110;

export function polarization(samples) {
  let max = samples[0];
  let min = samples[0];
  for (const s of samples) {
    if (s.delta > max.delta) max = s;
    if (s.delta < min.delta) min = s;
  }
  const range = max.delta - min.delta;
  return {
    polarized: range >= POLARIZATION_THRESHOLD,
    range,
    maxProfile: max.pid,
    minProfile: min.pid,
  };
}
