// Single place that knows the data file paths.
import sim from '../data/lleida_sim_ai_probabilistic_v3 (1).json';
import zonesFile from '../data/lleida_zones_map_companion_v1.json';
import { buildModel } from './engine/model.js';

export const model = buildModel(sim, zonesFile);
