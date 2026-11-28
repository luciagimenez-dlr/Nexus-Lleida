// Single place that knows the data file paths.
import sim from '../data/lleida_sim_ai_probabilistic_v3 (1).json';
import zonesFile from '../data/lleida_zones_map_companion_v1.json';
import { buildModel } from './engine/model.js';

export const model = buildModel(sim, zonesFile);

// zones.geojson may be empty or missing until a teammate draws it: read it raw
// and fall back to the hexagon mock when it has no features.
import zonesMock from './mocks/zones.mock.geojson?raw';

const rawZones = import.meta.glob('../data/zones.geojson', { query: '?raw', import: 'default', eager: true });

function parseFeatures(text) {
  try {
    const gj = JSON.parse(text);
    return Array.isArray(gj?.features) && gj.features.length ? gj : null;
  } catch {
    return null;
  }
}

const realZones = parseFeatures(Object.values(rawZones)[0] ?? '');
export const zonesGeojson = realZones ?? JSON.parse(zonesMock);
export const zonesProvisional = !realZones;

// Teammate-filled JSON files (may be empty): fall back to src/mocks/.
import poolMock from './mocks/citizens_pool.json';
import phrasesMock from './mocks/fallback_phrases.json';

const rawData = import.meta.glob(['../data/citizens_pool.json', '../data/fallback_phrases.json'], {
  query: '?raw', import: 'default', eager: true,
});

function parseOr(path, mock, ok) {
  try {
    const v = JSON.parse(rawData[path] ?? '');
    return ok(v) ? v : mock;
  } catch {
    return mock;
  }
}

export const citizensPool = parseOr('../data/citizens_pool.json', poolMock, (v) => Array.isArray(v) && v.length > 0);
export const fallbackPhrases = parseOr('../data/fallback_phrases.json', phrasesMock, (v) => v && typeof v === 'object' && Object.keys(v).length > 0);
