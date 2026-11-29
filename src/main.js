import './style.css';
import { model, zonesGeojson, citizensPool, fallbackPhrases } from './data.js';
import { createState } from './engine/state.js';
import { playTurn } from './ai/reactions.js';
import { createMap } from './ui/map.js';
import { renderBars } from './ui/bars.js';
import { renderDecisionPanel } from './ui/decisionPanel.js';
import { bubblesHtml } from './ui/reactions.js';
import { renderXp, celebrateUnlock } from './ui/hud.js';
import { showStamp } from './ui/stamp.js';
import { showDebate } from './ui/debate.js';
import { requestDebate, resolveDebate } from './ai/debate.js';
import { debateDue } from './engine/debate.js';
import { showStart } from './ui/start.js';
import { preloadAvatars, PROFILE_LABEL } from './ui/avatars.js';
import { renderDecisionView, renderBell, toastUpdated } from './ui/decisionView.js';
import { runOpinionRound, cityTalk } from './ai/opinion.js';
import { pendingEntries, shouldRunRound, markRead, unreadTotal } from './engine/opinion.js';
import { roundChanges } from './engine/summary.js';
import { chatAllowed, applyChat } from './engine/chat.js';
import { citizenOf, turnRng } from './engine/citizens.js';
import { citizenReply, judgeChat } from './ai/chat.js';
import { showChat } from './ui/chat.js';
import { explainGroups } from './engine/why.js';
import { SITUATIONS } from './content/situations.js';
import { situationDue, nextSituation, markSituation } from './engine/situations.js';
import { requestSituation } from './ai/situation.js';
import { showSituation } from './ui/situation.js';
import { roleOf } from './engine/role.js';
import { showEnd } from './ui/end.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 42);
const offline = params.get('offline') === '1';

let state = createState(model, seed);
let selectedDecision = null;
let paramValue = null;
let selectedZone = null;
let busy = false;
let openTurn = null; // decision view
let city = null; // { turn, version, lines, loading }
let roundBusy = false;
let lastRound = { turn: 0, at: Date.now() };
const chatOffers = new Map(); // decision turn -> { ready, open }
let lens = null; // pid whose satisfaction the map shows, or null for the zone overall
let sitOpen = false;
let sitSnooze = 0; // "Més tard": the situation comes back after the next action

document.querySelector('#app').innerHTML = `
  <aside class="panel panel--left"></aside>
  <main class="stage">
    <div id="map"></div>
    <div class="hud-top"><div class="xp"></div><button class="bell" aria-label="Notificacions"></button></div>
    <section class="dview" hidden role="dialog" aria-labelledby="dv-title"></section>
    <div class="lens-banner" hidden role="status"></div>
  </main>
  <aside class="panel panel--right"></aside>`;
const left = document.querySelector('.panel--left');
const right = document.querySelector('.panel--right');
const dview = document.querySelector('.dview');
const bell = document.querySelector('.bell');
const lensBanner = document.querySelector('.lens-banner');
const xp = document.querySelector('.xp');
const stage = document.querySelector('.stage');

const map = createMap(document.querySelector('#map'), {
  geojson: zonesGeojson,
  model,
  onSelect: (id) => {
    if (!model.zonesById[id]) return;
    selectedZone = id;
    render();
  },
});

function decide() {
  if (busy || !selectedDecision || !selectedZone) return;
  const id = selectedDecision;
  selectedDecision = null;
  const pv = paramValue;
  paramValue = null;
  runTurn({ decisionId: id, zoneId: selectedZone, paramValue: pv });
}

// One played decision, from the catalog or from a situation event.
async function runTurn({ decisionId, zoneId, paramValue: pv, situation = null, label = null, role = null }) {
  if (busy) return;
  busy = true;
  const d = model.decisionsById[decisionId];
  const z = model.zonesById[zoneId];
  map.hideBubbles();
  render();
  const stamp = showStamp(stage, { title: label ?? d.title, tier: d.tier, zone: `${z.id} · ${z.name}` });
  const turn = await playTurn({
    model, state, decisionId, zoneId,
    pool: citizensPool, phrases: fallbackPhrases, offline, paramValue: pv, situation: !!situation, label, role,
  });
  await stamp.done();
  state = situation ? markSituation(turn.state, situation.id) : turn.state;
  busy = false;
  render();
  const playedTurn = state.turn;
  const playedZone = state.lastResult.zoneId;
  if (turn.reactions.length) {
    map.showBubbles(playedZone, bubblesHtml(state, turn.reactions), { onOpen: () => openDecision(playedTurn) });
  }
  maybeRound();
  for (const t of state.lastResult.newlyUnlocked) await celebrateUnlock(stage, model, t);
  if (state.end) { showEnd(stage, model, state); return; }
  // A situation answer opens its explanation straight away.
  if (situation) { openDecision(playedTurn); return; }
  // Situations take priority over the polarization debate.
  if (maybeSituation()) return;

  // Debates are events: polarization (or every N turns), never a menu action.
  const debateReq = debateDue(state)
    ? requestDebate({ model, state, pool: citizensPool, phrases: fallbackPhrases, offline }) : null;
  if (debateReq) {
    const debate = await debateReq;
    if (state.turn === playedTurn && debate?.lines?.length) {
      const b = debate.speakers.find((x) => x.who === 'b');
      showDebate({
        model, state, debate,
        chatOffer: offerChat({ turn: playedTurn, zoneId: playedZone, pid: b.pid, citizen: b.citizen, delta: b.delta }),
        onChoose: async (choice) => {
          const res = await resolveDebate({ model, state, debate, choice, phrases: fallbackPhrases, offline });
          if (state.turn === playedTurn) { state = res.state; render(); }
          return res.reaction;
        },
      });
    }
  }
}

// Situations only appear between actions: never during a turn, never over an
// open decision report (closing the report checks again). Returns true if one opens.
function maybeSituation() {
  if (busy || sitOpen || openTurn != null || state.turn < sitSnooze || !situationDue(SITUATIONS, state)) return false;
  openSituation();
  return true;
}

async function openSituation() {
  const situation = nextSituation(SITUATIONS, state);
  if (!situation) return;
  sitOpen = true;
  const scene = await requestSituation({ model, state, situation, pool: citizensPool, offline });
  // The player opened a report or played while the scene was loading: retry later.
  if (busy || openTurn != null) { sitOpen = false; return; }
  showSituation({
    model, state, situation, scene,
    onChoose: (decisionId, pv, { label, role }) => { sitOpen = false; runTurn({ decisionId, zoneId: situation.zoneId, paramValue: pv, situation, label, role }); },
    onLater: () => { sitOpen = false; sitSnooze = state.turn + 1; },
  });
}

// Probes the citizen's opening line; resolves to an open() function, or
// null when there is no AI, both tries time out, or the round already had its chat.
async function offerChat({ turn, zoneId, pid, citizen, delta }) {
  if (offline || !chatAllowed(state)) return null;
  const entry = state.log.find((e) => e.turn === turn);
  if (!entry) return null;
  const row = explainGroups(model, entry).find((r) => r.pid === pid);
  const ctx = { model, decisionId: entry.decisionId, zoneId, pid, citizen, delta, need: row?.need, why: row?.why, label: entry.label, role: roleOf(model, state) };
  // The fast model sometimes hangs until the budget runs out; one retry usually answers.
  let opening = await citizenReply(ctx, []);
  if (!opening && chatAllowed(state)) opening = await citizenReply(ctx, []);
  if (!opening || !chatAllowed(state)) return null;
  return () => {
    if (!chatAllowed(state)) return;
    showChat({
      ctx: { citizen, pid, zoneName: model.zonesById[zoneId].name, sat: state.profiles[pid], need: row?.need },
      opening,
      reply: (history) => citizenReply(ctx, history),
      judge: async (history) => {
        if (!chatAllowed(state)) return { verdict: null, delta: 0 };
        const { verdict } = await judgeChat(ctx, history);
        if (!chatAllowed(state)) return { verdict: null, delta: 0 };
        const res = applyChat(state, model, { pid, zoneId, verdict });
        state = res.state;
        render();
        return { verdict, delta: res.delta };
      },
    });
  };
}

// Decision view offer: the most upset group of that decision in its zone.
function decisionChat(entry) {
  if (offline || !chatAllowed(state)) return null;
  let offer = chatOffers.get(entry.turn);
  if (!offer) {
    const worst = [...entry.samples].sort((x, y) => x.delta - y.delta)[0];
    const rng = turnRng({ seed: state.seed, turn: entry.turn - 1 }, entry.zoneId, 4);
    const citizen = citizenOf(model, entry.zoneId, citizensPool, worst.pid, rng);
    offer = { open: null };
    chatOffers.set(entry.turn, offer);
    offerChat({ turn: entry.turn, zoneId: entry.zoneId, pid: worst.pid, citizen, delta: worst.delta }).then((open) => {
      offer.open = open;
      // A failed offer is forgotten, so reopening the report asks again.
      if (!open && chatOffers.get(entry.turn) === offer) chatOffers.delete(entry.turn);
      if (open && openTurn === entry.turn) render();
    });
  }
  return offer.open ? () => { const o = offer.open; chatOffers.delete(entry.turn); o(); } : null;
}

// Opinion round every 3 turns or 60 s; a single call in flight at a time.
async function maybeRound() {
  if (roundBusy) return;
  const go = shouldRunRound({
    turn: state.turn, lastRoundTurn: lastRound.turn,
    msSinceLastRound: Date.now() - lastRound.at, pending: pendingEntries(state).length,
  });
  if (!go) return;
  roundBusy = true;
  const before = state;
  const r = await runOpinionRound({ model, state, offline });
  lastRound = { turn: r.state.turn, at: Date.now() };
  // Drop the round if a new turn was played while it was in flight.
  if (r.state.turn === state.turn) state = r.state;
  roundBusy = false;
  if (r.added && state === r.state) {
    const changes = roundChanges(before, state);
    const byZone = {};
    for (const c of changes) (byZone[c.zoneId] ??= []).push({ adj: c.adj, label: PROFILE_LABEL[c.pid] ?? c.pid });
    for (const [z, chips] of Object.entries(byZone)) map.showChips(z, chips);
    const turns = [...new Set(changes.map((c) => c.turn))];
    if (turns.length) toastUpdated(stage, turns);
    if (openTurn != null) state = markRead(state, openTurn);
    render();
    if (openTurn != null && turns.includes(openTurn)) loadCity();
  }
}
setInterval(maybeRound, 5000);

function openDecision(turn) {
  openTurn = turn;
  state = markRead(state, turn);
  if (city?.turn !== turn) city = null;
  render();
  if (!city) loadCity();
}

async function loadCity() {
  const entry = state.log.find((e) => e.turn === openTurn);
  if (!entry) return;
  city = { turn: entry.turn, version: entry.feedbackVersion, loading: true, lines: city?.turn === entry.turn ? city.lines : [] };
  render();
  const data = await cityTalk({ model, state, entry, offline });
  if (openTurn === entry.turn) {
    city = { turn: entry.turn, version: entry.feedbackVersion, lines: data.lines, source: data.source };
    render();
  }
}

function render() {
  const entry = state.log.find((e) => e.turn === openTurn) ?? null;
  if (city && !entry) city = null;
  renderDecisionView(dview, {
    model, state, entry, city: city?.turn === openTurn ? city : null,
    onClose: () => { openTurn = null; render(); bell.focus(); maybeSituation(); },
    onChat: entry ? decisionChat(entry) : null,
  });
  renderBell(bell, { unread: unreadTotal(state), pending: pendingEntries(state).length }, () => {
    const next = [...state.log].reverse().find((e) => e.unread) ?? state.log[state.log.length - 1];
    if (next) openDecision(next.turn);
  });
  map.setPins(state.log, openDecision);
  renderDecisionPanel(left, {
    model, state, selectedDecision, selectedZone, paramValue, busy,
    onPick: (id) => { selectedDecision = id; paramValue = model.decisionsById[id].param?.default ?? null; render(); },
    onParam: (v) => { paramValue = v; },
    onDecide: decide,
  });
  renderBars(right, model, state, { lens, onLens: (pid) => { lens = pid; render(); } });
  lensBanner.hidden = !lens;
  if (lens) {
    lensBanner.innerHTML = `Mapa de <b>${PROFILE_LABEL[lens]}</b> <span class="lens-banner__note">blau, més content · teula, menys</span> <button type="button">Tancar</button>`;
    lensBanner.querySelector('button').onclick = () => { lens = null; render(); };
  }
  renderXp(xp, model, state);
  map.update(state, selectedZone, lens ? { pid: lens, label: PROFILE_LABEL[lens] } : null);
}

render();
// Local SVGs load fast; the start screen waits for them so faces match the game.
preloadAvatars(model.profiles.map((p) => p.id)).finally(() => {
  render();
  showStart(model, maybeSituation);
});
