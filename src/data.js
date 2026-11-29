// Single place that knows the data file paths and normalizes their shapes.
import sim from '../data/lleida_sim_ai_probabilistic_v3 (1).json';
import zonesFile from '../data/lleida_zones_map_companion.json';
import zonesRaw from '../data/zones.geojson?raw';
import poolRaw from '../data/citizens_pool.json';
import phrases from '../data/fallback_phrases.json';
import { buildModel } from './engine/model.js';

export const model = buildModel(sim, zonesFile);

// The drawn file tags each feature with a key like {"Z3": 3} (sometimes plus a
// stray "" key) instead of {id}: normalize to {id, name} from the zones file.
export function normalizeZoneFeature(f, zonesById = {}) {
  const props = f?.properties ?? {};
  const id = props.id ?? Object.keys(props).find((k) => /^Z\d+$/.test(k));
  if (!id) return null;
  return { ...f, properties: { id, name: props.name ?? zonesById[id]?.name ?? id } };
}

const zonesParsed = JSON.parse(zonesRaw);
export const zonesGeojson = {
  ...zonesParsed,
  features: zonesParsed.features.map((f) => normalizeZoneFeature(f, model.zonesById)).filter(Boolean),
};

// Pool comes as { P1: [{id, nom, edat, zona, bio}], ... }; the engine wants a flat
// [{id, pid, name, age, zone, bio}] list.
export function normalizePool(raw) {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'object') return [];
  return Object.entries(raw).flatMap(([pid, list]) => (Array.isArray(list) ? list : []).map((c) => ({
    id: c.id, pid, name: c.nom ?? c.name, age: c.edat ?? c.age ?? null, zone: c.zona ?? c.zone ?? null, bio: c.bio ?? '',
  })));
}

export const citizensPool = normalizePool(poolRaw);
export const fallbackPhrases = phrases;

// Theme tag per decision (UI grouping only; the engine model drops it).
export const themeById = Object.fromEntries(
  sim.decisions.filter((d) => !Array.isArray(d) && d.theme).map((d) => [d.id, d.theme]),
);
