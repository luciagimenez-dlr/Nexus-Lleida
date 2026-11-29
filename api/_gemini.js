// Shared Gemini helpers for the serverless functions (files starting with _ are not routes).
import { GoogleGenAI } from '@google/genai';

// Default model for every call: in tests it answers the reactions call in 2-4 s,
// while the bigger Flash models were often overloaded (503) or took > 15 s.
export const DEFAULT_MODEL_FAST = 'gemini-3.5-flash-lite';

// Server-side time budgets per endpoint (ms). Each stays under the 10 s default
// limit of serverless functions and under the client timeout in src/ai/.
export const BUDGET = {
  react: 8000, // up to 12 groups: ~3.5 s typical
  chat: 5500,
  verdict: 5500,
  opinion: 7000,
  long: 9000, // situation, debate, city, judge
};

// Optional bigger model for situation, debate and city (GEMINI_MODEL_SMART in .env):
// tried first for at most SMART_MS, the fast model gets the rest of the budget.
const SMART_MS = 5000;
const MIN_TRY_MS = 1500;
const HEDGE_MAX_MS = 4000;

let client;
function getClient() {
  if (!process.env.GEMINI_API_KEY) throw new Error('missing GEMINI_API_KEY');
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

const fastModel = () => process.env.GEMINI_MODEL_FAST || DEFAULT_MODEL_FAST;
// Overload and per-minute quota errors are worth a second try.
const isTransient = (err) => /\b(429|500|503)\b|RESOURCE_EXHAUSTED|UNAVAILABLE|overloaded|high demand/i.test(String(err?.message ?? err));

// Structured-output call within one time budget. Returns parsed JSON.
// opts.smart: try GEMINI_MODEL_SMART first when set; the fast model gets the rest.
export async function generateJson({ budgetMs, smart = false, ...opts }) {
  const deadline = Date.now() + budgetMs;
  const left = () => deadline - Date.now();
  const smartModel = process.env.GEMINI_MODEL_SMART;
  if (smart && smartModel && smartModel !== fastModel() && left() > SMART_MS + MIN_TRY_MS) {
    try {
      return await generateOnce({ ...opts, model: smartModel, timeoutMs: SMART_MS, thinkingLevel: 'LOW' });
    } catch { /* fall through to the fast model */ }
  }
  return raceFast(opts, left, Math.min(HEDGE_MAX_MS, budgetMs / 2));
}

// Some requests hang until the timeout while an identical one answers in 2-3 s.
// So: if the first request has not answered after hedgeMs, or fails with a
// transient error, a second one is sent; the first answer wins and the other is
// cancelled. At most 2 requests per call.
function raceFast(opts, left, hedgeMs) {
  const cancel = new AbortController();
  return new Promise((resolve, reject) => {
    let running = 0;
    let tries = 0;
    let lastErr = new Error('no time left');
    let hedge = null;
    const finish = (fn, v) => { clearTimeout(hedge); cancel.abort(); fn(v); };
    const launch = () => {
      if (tries >= 2 || left() < MIN_TRY_MS) return false;
      tries++;
      running++;
      generateOnce({ ...opts, model: fastModel(), timeoutMs: left(), cancel: cancel.signal }).then(
        (v) => finish(resolve, v),
        (err) => {
          running--;
          lastErr = err;
          if (isTransient(err) && launch()) return;
          if (!running) finish(reject, lastErr);
        },
      );
      return true;
    };
    if (!launch()) return reject(lastErr);
    hedge = setTimeout(launch, hedgeMs);
  });
}

async function generateOnce({ model, systemInstruction, payload, schema, timeoutMs, thinkingLevel, cancel }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await getClient().models.generateContent({
      model,
      contents: JSON.stringify(payload),
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: schema,
        abortSignal: cancel ? AbortSignal.any([ctrl.signal, cancel]) : ctrl.signal,
        ...(thinkingLevel && { thinkingConfig: { thinkingLevel } }),
      },
    });
    return JSON.parse(res.text);
  } finally {
    clearTimeout(timer);
  }
}

// Minimal Node req/res helpers so the handlers run on Vercel and in the Vite dev middleware.
export async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  let raw = '';
  for await (const chunk of req) raw += chunk;
  return raw ? JSON.parse(raw) : {};
}

export function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export function handle(fn) {
  return async (req, res) => {
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'method_not_allowed' });
    try {
      sendJson(res, 200, await fn(await readBody(req)));
    } catch (err) {
      console.error(`[api] ${req.url}: ${String(err.message ?? err).slice(0, 300)}`);
      const status = err.name === 'AbortError' || /abort/i.test(err.message) ? 504 : 502;
      sendJson(res, status, { error: String(err.message ?? err) });
    }
  };
}
