// POST to an /api function with a hard timeout. Returns null on any failure.
export const AI_TIMEOUT_MS = 4000;
// Client waits a bit longer than the server-side 9 s debate timeout.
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
