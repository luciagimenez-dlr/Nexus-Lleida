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
