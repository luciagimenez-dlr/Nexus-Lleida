// Shared helpers for AI text: every generated line is cut to a word budget
// before it reaches the UI, whatever the model returned.
export const trimWords = (t, n) => String(t).trim().split(/\s+/).slice(0, n).join(' ');
