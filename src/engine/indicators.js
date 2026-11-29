// City indicators (plan v3, phase D): weighted means of group satisfaction, so a
// decision can also be read as "what happens to night safety, rest, ...".
import { finalDelta } from './opinion.js';
import { PROFILE_IDS, SAT_MIN, SAT_MAX } from './model.js';

// Convivència: how evenly satisfied the 12 groups are, not how satisfied on average.
// SAT_MAX when every group is equally well off; it drops CONVIVENCIA_SPREAD points
// per point of standard deviation, so pleasing some groups at the cost of others lowers it.
export const CONVIVENCIA_SPREAD = 2;
export function convivencia(profiles) {
  const v = PROFILE_IDS.map((p) => profiles[p] ?? 0);
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length);
  return Math.round(Math.min(SAT_MAX, Math.max(SAT_MIN, SAT_MAX - CONVIVENCIA_SPREAD * sd)));
}

export const INDICATORS = [
  { id: 'nit', name: 'Seguretat de nit', weights: { P3: 3, P10: 1, P1: 1, P8: 1 } },
  { id: 'descans', name: 'Descans', weights: { P1: 2, P6: 2, P10: 1 } },
  { id: 'economia', name: 'Vida econòmica', weights: { P4: 2, P5: 2, P9: 1, P7: 1 } },
  { id: 'espai', name: 'Espai per a tothom', weights: { P8: 2, P1: 1, P6: 1, P11: 1, P12: 1, P2: 1 } },
];

const weighted = (weights, value) => {
  let sum = 0, tot = 0;
  for (const [pid, w] of Object.entries(weights)) { sum += w * value(pid); tot += w; }
  return tot ? sum / tot : 0;
};

// profiles: { pid: satisfaction } -> [{ id, name, value }] (0..1000, rounded).
export function indicatorValues(profiles) {
  return [
    { id: 'convivencia', name: 'Convivència', value: convivencia(profiles), hint: 'Baixa quan uns grups hi surten guanyant i d\'altres hi perden. No mira si estan contents, sinó si estan igualats.' },
    ...INDICATORS.map((i) => ({ id: i.id, name: i.name, value: Math.round(weighted(i.weights, (p) => profiles[p] ?? 0)) })),
  ];
}

// Change of each indicator caused by one logged decision (opinion adjustments included).
// entry.convivencia: change of the Convivència index when the decision was taken.
export function indicatorDeltas(entry) {
  const has = new Set(entry.samples.map((s) => s.pid));
  return [
    ...(entry.convivencia != null ? [{ id: 'convivencia', name: 'Convivència', delta: entry.convivencia }] : []),
    ...INDICATORS.map((i) => ({
      id: i.id, name: i.name,
      delta: Math.round(weighted(i.weights, (p) => (has.has(p) ? finalDelta(entry, p) : 0))),
    })),
  ];
}
