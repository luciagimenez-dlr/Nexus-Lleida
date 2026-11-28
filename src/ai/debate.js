// Debate verdict: the engine applies the player's choice; AI writes how both sides react.
import { applyDebateChoice } from '../engine/debate.js';
import { buildDebatePayload } from './payload.js';
import { postJson } from './client.js';

const MAX_WORDS = 20;
const trimWords = (t) => String(t).trim().split(/\s+/).slice(0, MAX_WORDS).join(' ');

const FALLBACK = {
  win: 'Gràcies per escoltar-nos. Ara toca que es noti al barri.',
  lose: 'Ens heu deixat de banda. Això no s\'oblidarà fàcilment.',
  mid: 'No és el que volia, però almenys s\'ha buscat un punt mig.',
};

function fallbackLine(choice, side) {
  if (choice === 'mediate') return FALLBACK.mid;
  return choice === side ? FALLBACK.win : FALLBACK.lose;
}

// Returns { state, reaction: { source, lines: [{pid, txt, delta}] } }.
export async function resolveDebate({ model, state, choice, offline = false, post = postJson }) {
  const next = applyDebateChoice(state, model, choice);
  const r = next.lastResult;
  const { deltas } = r.debate;
  const { maxProfile, minProfile } = r.polarization;
  const sample = (pid) => r.samples.find((s) => s.pid === pid);
  const bySide = { a: maxProfile, b: minProfile };

  const base = buildDebatePayload(model, model.decisionsById[r.decisionId], r.zoneId, sample(maxProfile), sample(minProfile));
  const payload = {
    ...base,
    tria: choice === 'mediate' ? 'mediar' : choice,
    a: { ...base.a, delta: deltas[maxProfile] },
    b: { ...base.b, delta: deltas[minProfile] },
  };
  const ai = offline ? null : await post('/api/verdict', payload);
  const lines = Array.isArray(ai?.r) ? ai.r.filter((l) => bySide[l?.who] && typeof l.txt === 'string' && l.txt.trim()) : [];
  const ok = lines.length === 2 && lines[0].who === 'a' && lines[1].who === 'b';

  const out = ['a', 'b'].map((side, i) => ({
    pid: bySide[side],
    delta: deltas[bySide[side]],
    txt: ok ? trimWords(lines[i].txt) : fallbackLine(choice, side),
  }));
  return { state: next, reaction: { source: ok ? 'ai' : 'fallback', lines: out } };
}
