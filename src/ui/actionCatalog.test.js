import { describe, it, expect } from 'vitest';
import { themeCatalog, themeName, blockedText, paramInfo } from './actionCatalog.js';
import { createState } from '../engine/state.js';
import { model } from '../data.js';

describe('themeCatalog', () => {
  const state = createState(model, 1);
  const themes = Object.fromEntries(model.decisions.map((d, i) => [d.id, i % 2 ? 'gent-gran' : 'mobilitat']));
  const all = (groups) => groups.flatMap((g) => g.items);

  it('lists every decision of every tier in one list grouped by theme', () => {
    const groups = themeCatalog(model, state, { themes });
    expect(all(groups)).toHaveLength(model.decisions.length);
    expect(groups.map((g) => g.name)).toEqual(['Gent gran', 'Mobilitat']);
    const tiers = new Set(all(groups).map((i) => i.decision.tier));
    expect(tiers.size).toBe(model.tierOrder.length);
  });

  it('falls back to the sector name without themes', () => {
    const groups = themeCatalog(model, state);
    expect(all(groups)).toHaveLength(model.decisions.length);
    expect(groups.length).toBe(new Set(model.decisions.map((d) => d.sector)).size);
  });

  it('orders items by tier and filters by tier', () => {
    const items = themeCatalog(model, state, { themes })[0].items;
    const ranks = items.map((i) => model.tierOrder.indexOf(i.decision.tier));
    expect(ranks).toEqual([...ranks].sort((x, y) => x - y));
    const c2 = all(themeCatalog(model, state, { themes, tier: 'C2' }));
    expect(c2.length).toBe(model.decisions.filter((d) => d.tier === 'C2').length);
    expect(c2.every((i) => i.blocked === 'tier_locked')).toBe(true);
  });

  it('describes the unlock requirement', () => {
    const d = model.decisions.find((x) => x.tier === 'C2');
    expect(blockedText(model, state, d, 'tier_locked')).toBe(`Es desbloqueja a C2 · ${model.tiers.C2.unlock} d'influència`);
  });

  it('blocks used decisions', () => {
    const d = model.decisions.find((x) => x.tier === 'C1');
    const item = all(themeCatalog(model, { ...state, used: [d.id] })).find((i) => i.decision.id === d.id);
    expect(item.blocked).toBe('already_used');
  });

  it('formats theme names', () => {
    expect(themeName('medi-ambient')).toBe('Medi ambient');
  });

  it('reads param label or name', () => {
    expect(paramInfo(null)).toBeNull();
    expect(paramInfo({ label: 'Dies', min: 1, max: 5, default: 2 }).step).toBe(1);
    expect(paramInfo({ name: 'IBI', unit: '%', min: 0, max: 10, step: 1, default: 5 }).label).toBe('IBI');
  });
});
