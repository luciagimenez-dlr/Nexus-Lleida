import './style.css';
import { model, zonesGeojson, zonesProvisional } from './data.js';
import { createState, applyDecision } from './engine/state.js';
import { offerDecisions } from './engine/offer.js';
import { createMap } from './ui/map.js';
import { renderBars } from './ui/bars.js';
import { renderDecisionPanel } from './ui/decisionPanel.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 42);

let state = createState(model, seed);
let offer = offerDecisions(model, state);
let selectedDecision = null;
let selectedZone = null;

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

function decide() {
  if (!selectedDecision || !selectedZone) return;
  state = applyDecision(state, model, selectedDecision, selectedZone);
  offer = offerDecisions(model, state);
  selectedDecision = null;
  render();
}

function render() {
  renderDecisionPanel(left, {
    model, state, offer, selectedDecision, selectedZone,
    onPick: (id) => { selectedDecision = id; render(); },
    onDecide: decide,
  });
  renderBars(right, model, state);
  map.update(state, selectedZone);
}

render();
