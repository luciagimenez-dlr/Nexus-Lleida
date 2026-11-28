// Normalizes the raw JSON files into indexed lookups for the engine.
export const PROFILE_IDS = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9', 'P10', 'P11', 'P12'];
export const START_SAT = 500;
export const SAT_MIN = 0;
export const SAT_MAX = 1000;

export function buildModel(sim, zonesFile) {
  const profiles = sim.profiles.map(([id, short, persona, zone, triggers, ref, vol]) => ({
    id, short, persona, zone, triggers, ref, vol,
  }));
  profiles.forEach((p, i) => {
    if (p.id !== PROFILE_IDS[i]) throw new Error(`Profile order mismatch at ${i}: ${p.id}`);
  });

  const curves = {};
  for (const [code, branches] of Object.entries(sim.curves)) {
    curves[code] = branches.map(([prob, min, max, tag]) => ({ prob, min, max, tag }));
  }

  // Decisions come either as legacy arrays [id, tier, sector, title, curve] or as
  // objects {id, tier, sector, title, curves, kind, exposure, param?}.
  const decisions = sim.decisions.map((raw) => {
    const d = Array.isArray(raw)
      ? { id: raw[0], tier: raw[1], sector: raw[2], title: raw[3], curves: raw[4] }
      : raw;
    const { id, tier, sector, title } = d;
    const curve = [...d.curves];
    if (curve.length !== 12) throw new Error(`Decision ${id}: curve must have 12 codes`);
    for (const c of curve) if (!curves[c]) throw new Error(`Decision ${id}: unknown curve ${c}`);
    if (!sim.tiers[tier]) throw new Error(`Decision ${id}: unknown tier ${tier}`);
    return {
      id, tier, sector, title, curve,
      kind: d.kind ?? null,
      // Rule 2: a profile missing from an exposure map is not affected (0);
      // a decision with no exposure map at all affects everyone fully.
      exposure: d.exposure ? normalizeExposure(d.exposure, PROFILE_IDS) : null,
      zoneExposure: d.exposure_zones ?? d.exposureZones ?? null,
      param: d.param ?? null,
    };
  });
  const decisionsById = Object.fromEntries(decisions.map((d) => [d.id, d]));

  const zones = zonesFile.zones.map((z) => ({
    id: z.id,
    name: z.name,
    pop: z.pop,
    share: z.share,
    xy: z.grid_xy,
    landmark: z.landmark,
    description: z.profile,
    boosts: z.sector_boosts ?? {},
    profileShare: Object.fromEntries(PROFILE_IDS.map((pid) => [pid, z.profiles_P1_to_P12[pid]?.share ?? 0])),
  }));
  const zonesById = Object.fromEntries(zones.map((z) => [z.id, z]));

  const tierOrder = Object.entries(sim.tiers)
    .sort((a, b) => a[1].unlock - b[1].unlock)
    .map(([id]) => id);

  return {
    tiers: sim.tiers,
    rules: sim.meta?.ai_engine_rules ?? [],
    tierOrder,
    curves,
    profiles,
    sectors: sim.sectors,
    decisions,
    decisionsById,
    zones,
    zonesById,
  };
}

export function normalizeExposure(map, ids) {
  return Object.fromEntries(ids.map((id) => [id, Math.min(1, Math.max(0, Number(map[id] ?? 0)))]));
}
