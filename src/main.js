import './style.css';
import { model, zonesGeojson, zonesProvisional, citizensPool, fallbackPhrases } from './data.js';
import { createState } from './engine/state.js';
import { playTurn, requestDebate } from './ai/reactions.js';
import { offerDecisions } from './engine/offer.js';
import { createMap } from './ui/map.js';
import { renderBars } from './ui/bars.js';
import { renderDecisionPanel } from './ui/decisionPanel.js';
import { renderReactions } from './ui/reactions.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 42);
const offline = params.get('offline') === '1';

let state = createState(model, seed);
let offer = offerDecisions(model, state);
let selectedDecision = null;
let selectedZone = null;
let reactions = [];
let debate = null;
let busy = false;

document.querySelector('#app').innerHTML = `
  <aside class="panel panel--left"></aside>
  <main id="map"></main>
  <aside class="panel panel--right"></aside>`;
const left = document.querySelector('.panel--left');
const right = document.querySelector('.panel--right');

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
  const turn = await playTurn({
    model, state, decisionId: selectedDecision, zoneId: selectedZone,
    pool: citizensPool, phrases: fallbackPhrases, offline,
  });
  state = turn.state;
  reactions = turn.reactions;
  debate = null;
  offer = offerDecisions(model, state);
  selectedDecision = null;
  busy = false;
  render();
  if (state.lastResult.polarization.polarized) {
    const shownTurn = state.turn;
    const d = await requestDebate({ model, state, phrases: fallbackPhrases, offline });
    if (state.turn === shownTurn) { debate = d; render(); }
  }
}

function render() {
  renderDecisionPanel(left, {
    model, state, offer, selectedDecision, selectedZone,
    onPick: (id) => { selectedDecision = id; render(); },
    onDecide: decide,
  });
  renderBars(right, model, state);
  renderReactions(right, model, reactions, debate);
  map.update(state, selectedZone);
}

render();
