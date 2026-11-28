// Compact JSON payloads sent to /api/react and /api/debate.
export const MEMORY_IN_PROMPT = 3;

const oneLine = (text) => String(text ?? '').split(',')[0].trim();

export function decisionInfo(model, decision) {
  return { id: decision.id, titol: decision.title, sector: model.sectors[decision.sector]?.n ?? decision.sector, tier: decision.tier };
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

export function buildReactionPayload(model, state, decision, zoneId, citizens) {
  return {
    decisio: decisionInfo(model, decision),
    zona: zoneInfo(model, zoneId),
    memoria: zoneMemory(model, state, zoneId),
    ciutadans: citizens.map((c) => citizenInfo(model, decision, c)),
  };
}

// speakers: [{who, pid, citizen, delta}] (delta: original decision delta).
export function buildDebatePayload(model, decision, zoneId, speakers) {
  const vei = ({ who, pid, citizen, delta, tag }) => {
    const p = model.profiles.find((x) => x.id === pid);
    return {
      who, nom: citizen.name, edat: citizen.age, bio: citizen.bio,
      perfil: `${p.id} ${p.short}`, triggers: citizen.triggers ?? p.triggers, reaccio: tag, delta,
    };
  };
  return { decisio: decisionInfo(model, decision), zona: zoneInfo(model, zoneId), veins: speakers.map(vei) };
}
