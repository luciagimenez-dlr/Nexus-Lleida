import { describe, it, expect } from 'vitest';
import { model, citizensPool, fallbackPhrases, zonesGeojson, zonesProvisional, normalizePool, normalizeZoneFeature } from './data.js';
import { drawCitizens, fallbackPhrase, PHRASE_TAG } from './engine/citizens.js';
import { createRng } from './engine/rng.js';
import { playTurn } from './ai/reactions.js';
import { createState } from './engine/state.js';
import { prepareAvatarSvg, AVATAR_FILE } from './ui/avatars.js';
import { readFileSync, existsSync } from 'node:fs';

describe('current data files', () => {
  it('zones: companion and geojson agree on ids', () => {
    expect(zonesProvisional).toBe(false);
    const ids = zonesGeojson.features.map((f) => f.properties.id).sort();
    expect(ids).toEqual(model.zones.map((z) => z.id).sort());
    for (const f of zonesGeojson.features) expect(f.properties.name).toBe(model.zonesById[f.properties.id].name);
  });

  it('normalizes odd geojson properties', () => {
    expect(normalizeZoneFeature({ properties: { '': 2, Z2: 2 } }).properties.id).toBe('Z2');
    expect(normalizeZoneFeature({ properties: { foo: 1 } })).toBeNull();
  });

  it('flattens the pool keyed by profile', () => {
    expect(citizensPool.length).toBeGreaterThan(12);
    const c = citizensPool[0];
    expect(c).toMatchObject({ pid: 'P1' });
    expect(typeof c.name).toBe('string');
    expect(normalizePool({ P2: [{ id: 'x', nom: 'Oriol', edat: 20, zona: 'Z3' }] }))
      .toEqual([{ id: 'x', pid: 'P2', name: 'Oriol', age: 20, zone: 'Z3', bio: '' }]);
  });

  it('prefers citizens living in the played zone', () => {
    const pool = [
      { id: 'a', pid: 'P1', name: 'Fora', zone: 'Z9' },
      { id: 'b', pid: 'P1', name: 'Local', zone: 'Z1' },
    ];
    const only = { ...model, profiles: [model.profiles[0]] };
    for (let s = 1; s < 20; s++) expect(drawCitizens(only, 'Z1', pool, createRng(s), 1)[0].name).toBe('Local');
  });

  it('every curve tag finds a phrase for every profile', () => {
    const tags = new Set(Object.values(model.curves).flat().map((b) => b.tag));
    for (const tag of tags) {
      expect(PHRASE_TAG[tag]).toBeTruthy();
      for (const p of model.profiles) {
        const txt = fallbackPhrase(fallbackPhrases, tag, {}, createRng(1), p.id);
        expect(fallbackPhrases[p.id][PHRASE_TAG[tag]]).toContain(txt);
      }
    }
  });

  it('a turn without network uses the deterministic fallback', async () => {
    const state = createState(model, 42);
    const decisionId = model.decisions.find((d) => d.tier === 'C1').id;
    const t = await playTurn({ model, state, decisionId, zoneId: 'Z1', pool: citizensPool, phrases: fallbackPhrases });
    expect(t.reactions.length).toBeGreaterThan(0);
    for (const r of t.reactions) expect(r.source).toBe('fallback');
    expect(globalThis.fetch).toHaveBeenCalled();
  });
});

describe('avatars', () => {
  it('maps every profile to a file with three moods', () => {
    for (const p of model.profiles) {
      const path = `public/avatars/${AVATAR_FILE[p.id]}.svg`;
      expect(existsSync(path)).toBe(true);
      const svg = prepareAvatarSvg(readFileSync(path, 'utf8'));
      for (const m of ['crisis', 'normal', 'euphoria']) expect(svg).toContain(`data-mood="${m}"`);
      expect(svg).not.toMatch(/display:\s*none/);
      expect(svg).not.toMatch(/<svg[^>]*\swidth=/);
    }
  });
});
