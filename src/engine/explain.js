// Step-by-step explanation (Catalan) of how a logged decision was computed.
import { NEAR_DISTANCE, ZONE_DELTA_LIMIT } from './zones.js';
import { expectedDelta, adjustLimit, zoneHeat } from './opinion.js';

const sign = (n) => (n > 0 ? `+${n}` : `${n}`);
const r1 = (n) => sign(Math.round(n * 10) / 10);

export function explainDecision(model, entry) {
  const d = model.decisionsById[entry.decisionId];
  const tier = model.tiers[d.tier];
  const zone = model.zonesById[entry.zoneId];
  const boost = zone.boosts[d.sector] ?? 1.0;
  const steps = [];

  steps.push({
    title: `1. Escala del nivell ${d.tier}`,
    lines: [`S = ${tier.S}: cada delta de perfil és m × S × volatilitat, limitat a ±${tier.S}.`],
  });

  steps.push({
    title: '2. Sorteig de branca per perfil',
    lines: entry.samples.map((s, i) => {
      const p = model.profiles[i];
      const br = model.curves[s.code][s.branch];
      const raw = s.m * tier.S * p.vol;
      const clipped = Math.round(raw) !== s.delta ? ` → límit ${sign(s.delta)}` : '';
      return `${p.id} ${p.short}: corba ${s.code}, branca ${s.branch} «${br.tag}» (p=${br.prob}${s.ai ? ', triada per IA' : ''}) · m=${s.m.toFixed(2)} × ${tier.S} × ${p.vol} = ${r1(raw)}${clipped} · esperat ${sign(expectedDelta(model, d, p.id))}`;
    }),
  });

  const zi = entry.zoneImpact;
  steps.push({
    title: `3. Col·locació a ${zone.id} · ${zone.name}`,
    lines: [
      `Boost del sector ${d.sector} a la zona: ×${boost}.`,
      `Proximitat: ×1 a la zona, ×0,5 si dist < ${NEAR_DISTANCE}, ×0,2 a la resta; límit ±${ZONE_DELTA_LIMIT}.`,
      ...model.zones.map((z) => `${z.id}: factor ${zi[z.id].factor} × boost ${z.boosts[d.sector] ?? 1} → Σ delta·share = ${r1(zi[z.id].overall)}`),
    ],
  });

  steps.push({
    title: '4. Ciutat i influència',
    lines: [
      `Ciutat = Σ delta zona × share zona = ${r1(entry.cityDelta)}.`,
      `Influència = mitjana |delta| × ${tier.inf_mult} = ${sign(entry.influenceGain)}.`,
    ],
  });

  const adj = entry.samples.filter((s) => entry.adjust[s.pid]);
  if (adj.length) {
    const heat = zoneHeat(model, entry);
    steps.push({
      title: "5. Ajust per rondes d'opinió",
      lines: [
        ...adj.map((s) => `${s.pid}: ${sign(s.delta)} ${sign(entry.adjust[s.pid])} = ${sign(s.delta + entry.adjust[s.pid])} (màx. 30% → ±${adjustLimit(s.delta)})`),
        `${zone.id} ara: ${r1(heat[zone.id])}. La influència no canvia.`,
      ],
    });
  }
  return steps;
}
