import { describe, it, expect } from 'vitest';
import { model } from './testModel.js';
import { proximity, zoneDeltas, zoneOverallDelta, computeZoneImpact } from './zones.js';

const samplesOf = (delta) => model.profiles.map((p) => ({ pid: p.id, delta }));
const zone = (over) => ({
  id: 'ZT', xy: [50, 50], boosts: { S5: 1.5 }, share: 1,
  profileShare: Object.fromEntries(model.profiles.map((p) => [p.id, 1 / 12])),
  ...over,
});

describe('zones (rules 3-4)', () => {
  it('applies sector boost and defaults to 1.0', () => {
    const z = zone();
    expect(zoneDeltas(z, 'S5', samplesOf(20)).P1).toBe(30);
    expect(zoneDeltas(z, 'S1', samplesOf(20)).P1).toBe(20);
  });
  it('clamps zone delta to ±100', () => {
    const z = zone({ boosts: { S5: 1.5 } });
    expect(zoneDeltas(z, 'S5', samplesOf(100)).P1).toBe(100);
    expect(zoneDeltas(z, 'S5', samplesOf(-100)).P1).toBe(-100);
  });
  it('proximity: 1.0 target, 0.5 near, 0.2 far', () => {
    const t = zone();
    expect(proximity(t, t)).toBe(1);
    expect(proximity(t, zone({ id: 'A', xy: [60, 60] }))).toBe(0.5);
    expect(proximity(t, zone({ id: 'B', xy: [70, 50] }))).toBe(0.2);
  });
  it('overall delta is share-weighted', () => {
    const z = zone();
    expect(zoneOverallDelta(z, zoneDeltas(z, 'S1', samplesOf(12)))).toBeCloseTo(12);
  });
  it('city delta is sum of zone overall × share', () => {
    const d = model.decisionsById['S1.01'];
    const { zones, city } = computeZoneImpact(model, d, samplesOf(10), 'Z1');
    expect(zones.Z1.factor).toBe(1);
    const expected = model.zones.reduce((a, z) => a + zones[z.id].overall * z.share, 0);
    expect(city).toBeCloseTo(expected);
  });
  it('rejects unknown zone', () => {
    expect(() => computeZoneImpact(model, model.decisions[0], samplesOf(1), 'Z99')).toThrow();
  });
});
