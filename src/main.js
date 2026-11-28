import './style.css';
import { model, zonesGeojson, zonesProvisional, citizensPool, fallbackPhrases } from './data.js';
import { createState } from './engine/state.js';
import { playTurn, requestDebate } from './ai/reactions.js';
import { createMap } from './ui/map.js';
import { renderBars } from './ui/bars.js';
import { renderDecisionPanel } from './ui/decisionPanel.js';
import { bubblesHtml } from './ui/reactions.js';
import { renderXp, celebrateUnlock } from './ui/hud.js';
import { showStamp } from './ui/stamp.js';
import { showDebate } from './ui/debate.js';
import { showStart } from './ui/start.js';
import { preloadAvatars } from './ui/avatars.js';
import { renderDecisionView, renderBell } from './ui/decisionView.js';
import { runOpinionRound, cityTalk } from './ai/opinion.js';
import { pendingEntries, shouldRunRound, markRead, unreadTotal } from './engine/opinion.js';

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

document.querySelector('#app').innerHTML = `
  <aside class="panel panel--left"></aside>
  <main class="stage">
    <div id="map"></div>
    <div class="hud-top"><div class="xp"></div><button class="bell" aria-label="Notificacions"></button></div>
    <section class="dview" hidden role="dialog" aria-labelledby="dv-title"></section>
  </main>
  <aside class="panel panel--right"></aside>`;
const left = document.querySelector('.panel--left');
const right = document.querySelector('.panel--right');
const dview = document.querySelector('.dview');
const bell = document.querySelector('.bell');
const xp = document.querySelector('.xp');
const stage = document.querySelector('.stage');

const map = createMap(document.querySelector('#map'), {
  geojson: zonesGeojson,
  provisional: zonesProvisional,
  model,
  onSelect: (id) => {
    if (!model.zonesById[id]) return;
    selectedZone = id;
    render();
  },
});

async function decide() {
  if (busy || !selectedDecision || !selectedZone) return;
  busy = true;
  const d = model.decisionsById[selectedDecision];
  const z = model.zonesById[selectedZone];
  map.hideBubbles();
  render();
  const stamp = showStamp(stage, { title: d.title, tier: d.tier, zone: `${z.id} · ${z.name}` });
  const turn = await playTurn({
    model, state, decisionId: selectedDecision, zoneId: selectedZone,
    pool: citizensPool, phrases: fallbackPhrases, offline, paramValue,
  });
  await stamp.done();
  state = turn.state;
  selectedDecision = null;
  paramValue = null;
  busy = false;
  render();
  const playedTurn = state.turn;
  const playedZone = state.lastResult.zoneId;
  if (turn.reactions.length) {
    map.showBubbles(playedZone, bubblesHtml(state, turn.reactions), { onOpen: () => openDecision(playedTurn) });
  }
  maybeRound();

  const debateReq = state.lastResult.polarization.polarized
    ? requestDebate({ model, state, phrases: fallbackPhrases, offline }) : null;
  for (const t of state.lastResult.newlyUnlocked) await celebrateUnlock(stage, model, t);
  if (debateReq) {
    const debate = await debateReq;
    if (state.turn === playedTurn && debate?.lines?.length) showDebate({ model, state, debate });
  }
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
  const r = await runOpinionRound({ model, state, offline });
  lastRound = { turn: r.state.turn, at: Date.now() };
  // Merge only the log/satisfaction changes onto any state produced meanwhile.
  if (r.state.turn === state.turn) state = r.state;
  roundBusy = false;
  if (r.added) {
    if (openTurn != null) state = markRead(state, openTurn);
    render();
  }
}
setInterval(maybeRound, 5000);

function openDecision(turn) {
  openTurn = turn;
  state = markRead(state, turn);
  if (city?.turn !== turn) city = null;
  render();
}

async function loadCity() {
  const entry = state.log.find((e) => e.turn === openTurn);
  if (!entry) return;
  city = { turn: entry.turn, version: entry.feedbackVersion, loading: true, lines: [] };
  render();
  const data = await cityTalk({ model, state, entry, offline });
  if (openTurn === entry.turn) {
    city = { turn: entry.turn, version: entry.feedbackVersion, lines: data.lines };
    render();
  }
}

function render() {
  const entry = state.log.find((e) => e.turn === openTurn) ?? null;
  // New feedback invalidates the shown summary: the button reappears.
  if (city && (!entry || city.version !== entry.feedbackVersion) && !city.loading) city = null;
  renderDecisionView(dview, {
    model, entry, city: city?.turn === openTurn ? city : null,
    onClose: () => { openTurn = null; render(); bell.focus(); },
    onCity: loadCity,
  });
  renderBell(bell, unreadTotal(state), () => {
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
  renderBars(right, model, state);
  renderXp(xp, model, state);
  map.update(state, selectedZone);
}

render();
// Local SVGs load fast; the start screen waits for them so faces match the game.
preloadAvatars(model.profiles.map((p) => p.id)).finally(() => {
  render();
  showStart(model);
});
