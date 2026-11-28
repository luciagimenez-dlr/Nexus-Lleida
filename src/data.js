// Single place that knows the data file paths.
import sim from '../data/lleida_sim_ai_probabilistic_v3 (1).json';
import zonesFile from '../data/lleida_zones_map_companion.json';
import { buildModel } from './engine/model.js';

export const model = buildModel(sim, zonesFile);

// zones.geojson may be empty or missing until a teammate draws it: read it raw
// and fall back to the hexagon mock when it has no features.
import zonesMock from './mocks/zones.mock.geojson?raw';

const rawZones = import.meta.glob('../data/zones.geojson', { query: '?raw', import: 'default', eager: true });

// The drawn file tags each feature with a key like {"Z3": 3} (sometimes plus a
// stray "" key) instead of {id}: normalize to {id, name} from the zones file.
export function normalizeZoneFeature(f, zonesById = {}) {
  const props = f?.properties ?? {};
  const id = props.id ?? Object.keys(props).find((k) => /^Z\d+$/.test(k));
  if (!id) return null;
  return { ...f, properties: { id, name: props.name ?? zonesById[id]?.name ?? id } };
}

function parseFeatures(text) {
  try {
    const gj = JSON.parse(text);
    const features = (Array.isArray(gj?.features) ? gj.features : [])
      .map((f) => normalizeZoneFeature(f, model.zonesById)).filter(Boolean);
    return features.length ? { ...gj, features } : null;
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

function parseOr(path, mock, ok, map = (v) => v) {
  try {
    const v = JSON.parse(rawData[path] ?? '');
    return ok(v) ? map(v) : mock;
  } catch {
    return mock;
  }
}

// Pool comes as { P1: [{id, nom, edat, zona, bio}], ... }; the engine wants a flat
// [{id, pid, name, age, zone, bio}] list (the mock already has that shape).
export function normalizePool(raw) {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'object') return [];
  return Object.entries(raw).flatMap(([pid, list]) => (Array.isArray(list) ? list : []).map((c) => ({
    id: c.id, pid, name: c.nom ?? c.name, age: c.edat ?? c.age ?? null, zone: c.zona ?? c.zone ?? null, bio: c.bio ?? '',
  })));
}

export const citizensPool = parseOr('../data/citizens_pool.json', poolMock, (v) => normalizePool(v).length > 0, normalizePool);
export const fallbackPhrases = parseOr('../data/fallback_phrases.json', phrasesMock, (v) => v && typeof v === 'object' && Object.keys(v).length > 0);

// Theme tag per decision (UI grouping only; the engine model drops it).
export const themeById = Object.fromEntries(
  sim.decisions.filter((d) => !Array.isArray(d) && d.theme).map((d) => [d.id, d.theme]),
);
