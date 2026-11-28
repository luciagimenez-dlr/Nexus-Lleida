// Shared satisfaction thresholds and the terracota <-> paper <-> segre scale (0..1000).
export const CRISIS = 250;
export const EUPHORIA = 800;

export function satLevel(v) {
  if (v < CRISIS) return 'crisis';
  if (v > EUPHORIA) return 'euphoria';
  return 'normal';
}

export const MOOD_LABEL = { crisis: 'crisi', normal: '', euphoria: 'eufòria' };

const NEG = [169, 80, 43]; // terracota
const MID = [222, 206, 182]; // warm paper, a step darker so it reads on the map
const POS = [29, 106, 133]; // segre

const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));

export function satColor(v) {
  const t = Math.max(0, Math.min(1, v / 1000));
  const c = t < 0.5 ? mix(NEG, MID, t / 0.5) : mix(MID, POS, (t - 0.5) / 0.5);
  return `rgb(${c.join(' ')})`;
}
