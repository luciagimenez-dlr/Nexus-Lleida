// Situation event: the engine picks the speakers from the curated situation; the AI
// only writes the street argument (/api/situation). Fallback: the situation's own lines.
import { turnRng, citizenOf } from '../engine/citizens.js';
import { needsOf } from '../engine/why.js';
import { parseDebateLines } from './debate.js';
import { postJson, DEBATE_TIMEOUT_MS } from './client.js';

export function situationSpeakers(model, state, situation, pool) {
  const rng = turnRng(state, situation.zoneId, 5);
  return Object.entries(situation.sides).map(([who, pid]) => ({ who, pid, citizen: citizenOf(model, situation.zoneId, pool, pid, rng) }));
}

export function situationPayload(model, situation, speakers) {
  const z = model.zonesById[situation.zoneId];
  return {
    situacio: { titol: situation.title, context: situation.context },
    zona: { nom: z.name, landmark: z.landmark, descripcio: z.description },
    veins: speakers.map(({ who, pid, citizen }) => {
      const p = model.profiles.find((x) => x.id === pid);
      return { who, nom: citizen.name, edat: citizen.age, bio: citizen.bio, grup: p.short, necessitats: needsOf(p) };
    }),
  };
}

// Returns { source, speakers, lines: [{who, pid, txt}] }.
export async function requestSituation({ model, state, situation, pool, offline = false, post = postJson }) {
  const speakers = situationSpeakers(model, state, situation, pool);
  const byWho = Object.fromEntries(speakers.map((s) => [s.who, s]));
  const ai = offline ? null : await post('/api/situation', situationPayload(model, situation, speakers), { timeoutMs: DEBATE_TIMEOUT_MS });
  const parsed = parseDebateLines(ai, Object.keys(byWho));
  const lines = parsed ?? situation.lines.filter((l) => byWho[l.who]);
  return { source: parsed ? 'ai' : 'fallback', speakers, lines: lines.map((l) => ({ ...l, pid: byWho[l.who].pid })) };
}
