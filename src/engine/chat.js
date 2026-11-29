// Bloc F: the player argues 1:1 with a citizen (max CHAT_MAX_EXCHANGES exchanges).
// The AI judge returns canvi_postura in [-1, 1]; this module turns it into a
// bounded delta (±CHAT_MAX_DELTA) on that profile, city-wide and in its zone.
// One chat per round.
import { SAT_MIN, SAT_MAX, PROFILE_IDS } from './model.js';
import { clamp } from './sample.js';
import { zoneOverall } from './state.js';

export const CHAT_MAX_DELTA = 40;
export const CHAT_MAX_EXCHANGES = 3;

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

// Validates the judge answer. Returns { scorePlayer, scoreCitizen, verdict, change } or null.
export function parseVerdict(ai) {
  const sp = num(ai?.score_jugador);
  const sc = num(ai?.score_ciutada);
  const ch = num(ai?.canvi_postura);
  const verdict = typeof ai?.veredicte === 'string' ? ai.veredicte.trim() : '';
  if (sp == null || sc == null || ch == null || !verdict) return null;
  return {
    scorePlayer: clamp(Math.round(sp), 0, 10),
    scoreCitizen: clamp(Math.round(sc), 0, 10),
    verdict,
    change: clamp(ch, -1, 1),
    relevance: num(ai?.respon_necessitat) == null ? null : clamp(Math.round(ai.respon_necessitat), 0, 10),
  };
}

// canvi_postura -> integer delta in [-CHAT_MAX_DELTA, CHAT_MAX_DELTA].
// If the citizen moves towards the player (change > 0) the player always earns
// points. If the posture barely moves but the player won on arguments, the
// score gap still gives up to half of CHAT_MAX_DELTA. A negative change only
// applies when the citizen did not lose on scores.
// Plan v3: off-topic arguments (relevance < CHAT_MIN_RELEVANCE) never earn points.
export const CHAT_SCORE_SHARE = 0.5;
export const CHAT_MIN_RELEVANCE = 6;
export function chatDelta(v) {
  if (num(v?.change) == null) return 0;
  const change = clamp(v.change, -1, 1);
  const gap = (v.scorePlayer ?? 0) - (v.scoreCitizen ?? 0);
  let d = Math.round(change * CHAT_MAX_DELTA);
  if (d < 0 && gap > 0) d = 0;
  if (d <= 0 && gap > 0) d = Math.max(d, Math.round((gap / 10) * CHAT_SCORE_SHARE * CHAT_MAX_DELTA));
  if (v.relevance != null && v.relevance < CHAT_MIN_RELEVANCE) d = Math.min(d, 0);
  return clamp(d, -CHAT_MAX_DELTA, CHAT_MAX_DELTA) || 0;
}

export function chatAllowed(state) {
  return !state.end && state.chatRound !== state.round;
}

// Applies the judged chat to profile pid (city-wide) and to its zone.
export function applyChat(state, model, { pid, zoneId, verdict }) {
  if (!chatAllowed(state)) throw new Error('Chat already used this round');
  if (!PROFILE_IDS.includes(pid)) throw new Error(`Unknown profile ${pid}`);
  const zone = model.zonesById[zoneId];
  if (!zone) throw new Error(`Unknown zone ${zoneId}`);
  const delta = chatDelta(verdict);

  const profiles = { ...state.profiles, [pid]: clamp(state.profiles[pid] + delta, SAT_MIN, SAT_MAX) };
  const prev = state.zones[zoneId];
  const sat = { ...prev.sat, [pid]: clamp(prev.sat[pid] + delta, SAT_MIN, SAT_MAX) };
  const zones = { ...state.zones, [zoneId]: { ...prev, sat, overall: zoneOverall(zone, sat) } };
  return { state: { ...state, profiles, zones, chatRound: state.round }, delta };
}
