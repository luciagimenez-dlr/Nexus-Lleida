// Bloc F: the player talks 1:1 with a citizen (max CHAT_MAX_EXCHANGES exchanges).
// The AI judge (or localVerdict as fallback) returns canvi_postura in [-1, 1];
// this module turns it into a bounded delta (±CHAT_MAX_DELTA) on that profile, city-wide and in its zone.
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
// The citizen's view of the topic gets better (change > 0), worse (change < 0)
// or stays (|change| < CHAT_DEAD_ZONE). Off-topic talk (relevance below
// CHAT_MIN_RELEVANCE) never improves it, but being dismissive can still hurt.
export const CHAT_MIN_RELEVANCE = 6;
export const CHAT_DEAD_ZONE = 0.15;
export function chatDelta(v) {
  if (num(v?.change) == null) return 0;
  const change = clamp(v.change, -1, 1);
  if (Math.abs(change) < CHAT_DEAD_ZONE) return 0;
  let d = Math.round(change * CHAT_MAX_DELTA);
  if (v.relevance != null && v.relevance < CHAT_MIN_RELEVANCE) d = Math.min(d, 0);
  return clamp(d, -CHAT_MAX_DELTA, CHAT_MAX_DELTA) || 0;
}

// Local judge used when the AI judge is unavailable: word overlap with the topic
// (need, decision, what the citizen said) plus simple cues of concreteness,
// empathy and dismissiveness in the player's lines. Same shape as parseVerdict.
const norm = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const stems = (t) => new Set(norm(t).split(/[^a-z0-9]+/).filter((w) => w.length >= 5).map((w) => w.slice(0, 5)));
const CONCRETE = /\d|\bhores?\b|\bcada\b|setmana|dilluns|dimarts|dimecres|dijous|divendres|dissabte|diumenge|carrer|placa|em comprometo|compromis|farem|posarem|parlare|proposo|podem|acordem|quedem|baixarem|portare|avisare/;
const EMPATHY = /entenc|comprenc|tens rao|teniu rao|ho sento|t'escolto|us escolto|perdona|ja veig|normal que/;
const DISMISSIVE = /aguanta|exagera|no es (el meu|cosa meva)|calla|m'es igual|tant se val|no m'importa|que et (mudis|canviis)|idiota|imbecil|pesat|queixica/;

export function localVerdict({ history, need, topic }) {
  const player = history.filter((h) => h.who === 'player').map((h) => h.txt).join(' ');
  const said = norm(player);
  const ref = stems([need, topic, ...history.filter((h) => h.who === 'citizen').map((h) => h.txt)].join(' '));
  const hits = [...stems(player)].filter((w) => ref.has(w)).length;
  const relevance = clamp(hits ? 4 + 2 * hits : 2, 0, 10);
  const concrete = CONCRETE.test(said) ? 1 : 0;
  const empathy = EMPATHY.test(said) ? 1 : 0;
  const rude = DISMISSIVE.test(said) ? 1 : 0;
  const change = clamp((relevance >= CHAT_MIN_RELEVANCE ? 0.2 : 0) + 0.25 * concrete + 0.15 * empathy - 0.7 * rude, -1, 1);
  const verdict = rude ? 'Li has tret importància al que li passa i ara ho veu pitjor.'
    : change >= CHAT_DEAD_ZONE ? `Has parlat del que li preocupa${concrete ? ' amb propostes concretes' : ''} i ho veu una mica millor.`
      : relevance < CHAT_MIN_RELEVANCE ? 'Heu parlat d\'altres coses: continua pensant el mateix.'
        : 'T\'ha escoltat, però sense res concret no canvia d\'opinió.';
  return {
    scorePlayer: clamp(Math.round(3 + relevance * 0.3 + 2 * concrete + empathy - 3 * rude), 0, 10),
    scoreCitizen: 6,
    verdict,
    change,
    relevance,
    local: true,
  };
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
