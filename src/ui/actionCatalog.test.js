import { describe, it, expect } from 'vitest';
import { tierCatalog, blockedText, paramInfo } from './actionCatalog.js';
import { createState } from '../engine/state.js';
import { model } from '../data.js';

describe('tierCatalog', () => {
  const state = createState(model, 1);

  it('lists every decision of the tier grouped by sector', () => {
    const groups = tierCatalog(model, state, 'C1');
    const n = groups.reduce((s, g) => s + g.items.length, 0);
    expect(n).toBe(model.decisions.filter((d) => d.tier === 'C1').length);
    expect(groups.every((g) => g.items.every((i) => i.decision.sector === g.sector))).toBe(true);
    expect(groups.flatMap((g) => g.items).every((i) => i.blocked === null)).toBe(true);
  });

  it('blocks locked tiers with the unlock requirement', () => {
    const items = tierCatalog(model, state, 'C2').flatMap((g) => g.items);
    expect(items.every((i) => i.blocked === 'tier_locked')).toBe(true);
    expect(blockedText(model, state, items[0].decision, 'tier_locked')).toContain(String(model.tiers.C2.unlock));
  });

  it('blocks used decisions', () => {
    const d = model.decisions.find((x) => x.tier === 'C1');
    const used = { ...state, used: [d.id] };
    const item = tierCatalog(model, used, 'C1').flatMap((g) => g.items).find((i) => i.decision.id === d.id);
    expect(item.blocked).toBe('already_used');
  });

  it('reads param label or name', () => {
    expect(paramInfo(null)).toBeNull();
    expect(paramInfo({ label: 'Dies', min: 1, max: 5, default: 2 }).step).toBe(1);
    expect(paramInfo({ name: 'IBI', unit: '%', min: 0, max: 10, step: 1, default: 5 }).label).toBe('IBI');
  });
});
