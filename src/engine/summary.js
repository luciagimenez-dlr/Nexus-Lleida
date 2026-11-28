// Post-decision summary (plan v2 point 2, 5, 8): per-group rows, the groups the
// player prioritizes or forgets (cumulative final delta weighted by city share),
// a one-sentence headline and the +/- chips produced by an opinion round.
import { PROFILE_IDS } from './model.js';
import { finalDelta } from './opinion.js';

// City-wide share of each profile: Σ zone share × profile share in the zone, normalized.
export function profileShares(model) {
  const raw = Object.fromEntries(PROFILE_IDS.map((p) => [p, 0]));
  for (const z of model.zones) for (const p of PROFILE_IDS) raw[p] += (z.share ?? 0) * (z.profileShare[p] ?? 0);
  const tot = Object.values(raw).reduce((a, b) => a + b, 0) || 1;
  return Object.fromEntries(PROFILE_IDS.map((p) => [p, raw[p] / tot]));
}

// One row per group, affected first, sorted by final delta (desc).
export function groupRows(entry) {
  return entry.samples
    .map((s) => ({ pid: s.pid, delta: s.delta, adj: entry.adjust[s.pid] ?? 0, final: finalDelta(entry, s.pid), affected: s.affected !== false }))
    .sort((a, b) => (b.affected - a.affected) || (b.final - a.final) || a.pid.localeCompare(b.pid, 'en', { numeric: true }));
}

// Σ final delta × share per group over the log up to (and including) uptoTurn.
export function groupBalance(model, log, uptoTurn = Infinity) {
  const share = profileShares(model);
  const bal = Object.fromEntries(PROFILE_IDS.map((p) => [p, 0]));
  for (const e of log) {
    if (e.turn > uptoTurn) continue;
    for (const p of PROFILE_IDS) bal[p] += finalDelta(e, p) * share[p];
  }
  return bal;
}

// Top k groups with positive balance and bottom k with negative balance.
export function priorities(model, log, uptoTurn = Infinity, k = 2) {
  const bal = groupBalance(model, log, uptoTurn);
  const sorted = PROFILE_IDS.map((p) => ({ pid: p, v: bal[p] })).sort((a, b) => b.v - a.v);
  return {
    balance: bal,
    prioritized: sorted.filter((r) => r.v > 0).slice(0, k).map((r) => r.pid),
    forgotten: sorted.filter((r) => r.v < 0).reverse().slice(0, k).map((r) => r.pid),
  };
}

const list = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} i ${names[names.length - 1]}` : names[0]);

// One sentence in Catalan. label: pid -> group name.
export function headline(entry, label) {
  const rows = groupRows(entry).filter((r) => r.affected);
  const win = rows.filter((r) => r.final > 0).slice(0, 2).map((r) => label(r.pid));
  const lose = rows.filter((r) => r.final < 0).reverse().slice(0, 2).map((r) => label(r.pid));
  const c = Math.round(entry.cityDelta);
  const city = `la ciutat ${c > 0 ? `+${c}` : c}`;
  if (!win.length && !lose.length) return `Ningú no ho nota gaire; ${city}.`;
  if (!lose.length) return `Hi guanyen ${list(win)} i ningú no hi perd; ${city}.`;
  if (!win.length) return `Hi perden ${list(lose)} i ningú no hi guanya; ${city}.`;
  return `Hi guanyen ${list(win)}, hi perden ${list(lose)}; ${city}.`;
}

// +/- chips from an opinion round: new voices with a non-zero adjustment, summed per (turn, group).
export function roundChanges(prev, next) {
  const before = new Map((prev.log ?? []).map((e) => [e.turn, e.voices.length]));
  const out = [];
  for (const e of next.log ?? []) {
    const fresh = e.voices.slice(before.get(e.turn) ?? 0).filter((v) => v.adj);
    const sum = {};
    for (const v of fresh) sum[v.pid] = (sum[v.pid] ?? 0) + v.adj;
    for (const [pid, adj] of Object.entries(sum)) if (adj) out.push({ turn: e.turn, zoneId: e.zoneId, pid, adj });
  }
  return out;
}
