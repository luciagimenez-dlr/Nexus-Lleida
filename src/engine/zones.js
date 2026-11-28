// Zone rules 3-4 (zones file) plus spatial placement falloff, zone exposure
// (plan v2 point 7) and the zone's moment (point 10, see context.js).
import { clamp } from './sample.js';
import { zoneMoment } from './context.js';

export const ZONE_DELTA_LIMIT = 100;
export const NEAR_DISTANCE = 20;

export function proximity(targetZone, zone) {
  if (zone.id === targetZone.id) return 1.0;
  const d = Math.hypot(zone.xy[0] - targetZone.xy[0], zone.xy[1] - targetZone.xy[1]);
  return d < NEAR_DISTANCE ? 0.5 : 0.2;
}

export function zoneDeltas(zone, sector, samples, factor = 1) {
  const boost = zone.boosts[sector] ?? 1.0;
  return Object.fromEntries(
    samples.map((s) => [
      s.pid,
      clamp(Math.round(s.delta * boost * factor), -ZONE_DELTA_LIMIT, ZONE_DELTA_LIMIT),
    ]),
  );
}

export function zoneOverallDelta(zone, deltas) {
  let sum = 0;
  for (const [pid, d] of Object.entries(deltas)) sum += d * (zone.profileShare[pid] ?? 0);
  return sum;
}

export const zoneExposureOf = (decision, zoneId) => decision.zoneExposure?.[zoneId] ?? 1;

// Returns per-zone deltas for a decision placed on targetZoneId, plus the city delta.
// zoneStates (state.zones) enables fatigue and crisis; without it the moment is neutral.
export function computeZoneImpact(model, decision, samples, targetZoneId, zoneStates = null) {
  const target = model.zonesById[targetZoneId];
  if (!target) throw new Error(`Unknown zone ${targetZoneId}`);
  const zones = {};
  let city = 0;
  for (const z of model.zones) {
    const near = proximity(target, z);
    const exposure = zoneExposureOf(decision, z.id);
    const moment = zoneStates ? zoneMoment(zoneStates[z.id], z.id, decision.sector) : null;
    const factor = near * exposure * (moment?.factor ?? 1);
    const deltas = zoneDeltas(z, decision.sector, samples, factor);
    const overall = zoneOverallDelta(z, deltas);
    zones[z.id] = { factor, proximity: near, exposure, moment, deltas, overall };
    city += overall * z.share;
  }
  return { zones, city };
}
