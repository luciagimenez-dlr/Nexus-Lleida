// Shared satisfaction thresholds and colors (0..1000 scale).
export const CRISIS = 250;
export const EUPHORIA = 800;

export function satLevel(v) {
  if (v < CRISIS) return 'crisis';
  if (v > EUPHORIA) return 'euphoria';
  return 'normal';
}

const COLORS = { crisis: '#d64541', euphoria: '#e0a800', normal: '#3b82c4' };

export function satColor(v) {
  return COLORS[satLevel(v)];
}
