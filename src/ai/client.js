// POST to an /api function with a hard timeout. Returns null on any failure.
// Each client timeout is a bit longer than the server budget in api/_gemini.js.
export const AI_TIMEOUT_MS = 6000; // chat, verdict (server: 5.5 s)
// Situation, debate, city, judge (server: 9 s).
export const DEBATE_TIMEOUT_MS = 10000;

export async function postJson(url, body, { timeoutMs = AI_TIMEOUT_MS, fetchImpl = globalThis.fetch } = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
