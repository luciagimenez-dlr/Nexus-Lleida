// Plan v2 point 10: the moment matters. Repeating a sector on the same zone
// tires it out; a zone in crisis amplifies whatever hits it.
import { MEMORY_SIZE } from './config.js';

export const FATIGUE_STEP = 0.25;
export const FATIGUE_MIN = 0.4;
export const CRISIS_BELOW = 250;
export const CRISIS_AMP = 1.5;

// zoneState: { overall, memory: [{ sector, target, ... }] } from state.zones.
export function zoneMoment(zoneState, zoneId, sector) {
  const memory = (zoneState?.memory ?? []).slice(-MEMORY_SIZE);
  const repeats = memory.filter((m) => m.sector === sector && m.target === zoneId).length;
  const fatigue = Math.max(FATIGUE_MIN, 1 - FATIGUE_STEP * repeats);
  const crisis = (zoneState?.overall ?? Infinity) < CRISIS_BELOW;
  const amp = crisis ? CRISIS_AMP : 1;
  return { repeats, fatigue, crisis, amp, factor: fatigue * amp };
}
