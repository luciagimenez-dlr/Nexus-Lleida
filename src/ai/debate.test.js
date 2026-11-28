import { describe, it, expect } from 'vitest';
import { resolveDebate } from './debate.js';
import { createState, applyDecision } from '../engine/state.js';
import { model } from '../engine/testModel.js';

function polarized() {
  const s1 = applyDecision(createState(model, 42), model, model.decisions[0].id, 'Z1');
  return { ...s1, lastResult: { ...s1.lastResult, polarization: { ...s1.lastResult.polarization, polarized: true } } };
}

describe('resolveDebate', () => {
  it('applies engine deltas and uses fallback text offline', async () => {
    const s = polarized();
    const { state, reaction } = await resolveDebate({ model, state: s, choice: 'b', offline: true });
    expect(state.lastResult.debate.choice).toBe('b');
    expect(reaction.source).toBe('fallback');
    expect(reaction.lines[1].delta).toBeGreaterThan(0);
    expect(reaction.lines[0].delta).toBeLessThan(0);
  });
  it('uses AI text but keeps engine deltas', async () => {
    const s = polarized();
    let sent;
    const post = async (url, body) => { sent = body; return { r: [{ who: 'a', txt: 'Bé!' }, { who: 'b', txt: 'Mal.' }] }; };
    const { reaction } = await resolveDebate({ model, state: s, choice: 'mediate', post });
    expect(sent.tria).toBe('mediar');
    expect(reaction.source).toBe('ai');
    expect(reaction.lines.map((l) => l.txt)).toEqual(['Bé!', 'Mal.']);
  });
  it('falls back on malformed AI output', async () => {
    const post = async () => ({ r: [{ who: 'b', txt: 'x' }] });
    const { reaction } = await resolveDebate({ model, state: polarized(), choice: 'a', post });
    expect(reaction.source).toBe('fallback');
  });
});
