// Compact JSON payloads sent to /api/react and /api/debate.
import { needsOf } from '../engine/why.js';
import { ROLES } from '../engine/role.js';

export const MEMORY_IN_PROMPT = 3;

const oneLine = (text) => String(text ?? '').split(',')[0].trim();

// played: { label?, role? } from the log entry / lastResult, so the AI sees the
// decision as the player chose it and who took it (neighbour or government).
export function decisionInfo(model, decision, played = null) {
  return {
    id: decision.id,
    titol: played?.label ?? decision.title,
    sector: model.sectors[decision.sector]?.n ?? decision.sector,
    tier: decision.tier,
    ...(played?.role && { qui_decideix: ROLES[played.role].prompt }),
  };
}

export function zoneInfo(model, zoneId) {
  const z = model.zonesById[zoneId];
  return { nom: z.name, landmark: z.landmark, perfil: oneLine(z.description) };
}

export function zoneMemory(model, state, zoneId) {
  return state.zones[zoneId].memory.slice(-MEMORY_IN_PROMPT).map((m) => ({
    id: m.id, titol: model.decisionsById[m.id]?.title ?? m.id, delta: m.delta,
  }));
}

export function citizenInfo(model, decision, citizen) {
  const i = model.profiles.findIndex((p) => p.id === citizen.pid);
  const p = model.profiles[i];
  const branches = model.curves[decision.curve[i]];
  return {
    id: citizen.id,
    perfil: `${p.id} ${p.short}`,
    edat: citizen.age,
    bio: citizen.bio,
    triggers: citizen.triggers ?? p.triggers,
    br: branches.map((b, idx) => ({ b: idx, p: b.prob, tag: b.tag })),
  };
}

// Plan v3: one entry per affected group, with its needs so the AI can say which one it touches.
export function groupInfo(model, decision, pid) {
  const i = model.profiles.findIndex((p) => p.id === pid);
  const p = model.profiles[i];
  return {
    pid,
    perfil: p.short,
    persona: p.persona,
    necessitats: needsOf(p),
    exposicio: decision.exposure ? decision.exposure[pid] : 1,
    br: model.curves[decision.curve[i]].map((b, idx) => ({ b: idx, p: b.prob, tag: b.tag })),
  };
}

export function buildReactionPayload(model, state, decision, zoneId, pids, paramValue = null, played = null) {
  const z = model.zonesById[zoneId];
  return {
    decisio: {
      ...decisionInfo(model, decision, played),
      tipus: decision.kind,
      ...(decision.param && { parametre: `${decision.param.label}: ${paramValue ?? decision.param.default}` }),
    },
    zona: { ...zoneInfo(model, zoneId), descripcio: z.description },
    memoria: zoneMemory(model, state, zoneId),
    grups: pids.map((pid) => groupInfo(model, decision, pid)),
  };
}

// speakers: [{who, pid, citizen, delta}] (delta: original decision delta).
export function buildDebatePayload(model, decision, zoneId, speakers, played = null) {
  const vei = ({ who, pid, citizen, delta, tag }) => {
    const p = model.profiles.find((x) => x.id === pid);
    return {
      who, nom: citizen.name, edat: citizen.age, bio: citizen.bio,
      perfil: `${p.id} ${p.short}`, triggers: citizen.triggers ?? p.triggers, reaccio: tag, delta,
    };
  };
  return { decisio: decisionInfo(model, decision, played), zona: zoneInfo(model, zoneId), veins: speakers.map(vei) };
}
