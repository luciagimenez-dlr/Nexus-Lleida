// Shared HTML escaping and signed-number formatting for the UI.
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ENTITIES[c]);

// "+12", "−8" (typographic minus), "0".
export const sign = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
