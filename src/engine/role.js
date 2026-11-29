// Player role (feedback v3): with little influence the player lives the city as a
// neighbour; from a government tier (data: tiers[t].role "Implementador_*") they
// act from the town hall. Situations, chats and AI prompts follow this role.
export const ROLES = {
  vei: { id: 'vei', name: 'Veïnat', prompt: 'un veí o veïna del barri, sense cap càrrec' },
  govern: { id: 'govern', name: 'Govern municipal', prompt: 'algú del govern municipal (regidoria o alcaldia)' },
};

export function roleOf(model, state) {
  const r = model.tiers[state.tier]?.role ?? '';
  return r.startsWith('Implementador') ? 'govern' : 'vei';
}

// Title of a played decision as the player saw it (situations may relabel it).
export const titleOf = (model, entry) => entry?.label ?? model.decisionsById[entry?.decisionId]?.title ?? '';
