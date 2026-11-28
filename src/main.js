import { model } from './data.js';
import { createState } from './engine/state.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 42);
const state = createState(model, seed);

document.querySelector('#app').textContent = `Nexus Lleida — ${model.decisions.length} decisions, llavor ${state.seed}`;
