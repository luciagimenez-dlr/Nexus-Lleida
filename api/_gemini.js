// Shared Gemini helpers for the serverless functions (files starting with _ are not routes).
import { GoogleGenAI } from '@google/genai';

// Calls rotate over a pool of models so one overloaded model (503) or one
// per-model quota (429) does not take the AI down. Lite models answer the chat
// in 1-4 s; the bigger Flash models (3.7, 3.8) took 6-9 s or answered 503 in
// tests, so none is used by default. When set, one is tried first for
// situation, debate and city.
// Override with comma lists in .env: GEMINI_MODELS_FAST, GEMINI_MODELS_SMART.
export const DEFAULT_MODELS_FAST = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
export const DEFAULT_MODELS_SMART = [];

// Server-side time budgets per endpoint (ms). Each stays under the 10 s default
// limit of serverless functions and under the client timeout in src/ai/.
export const BUDGET = {
  react: 8000, // up to 12 groups: ~3.5 s typical
  chat: 5500,
  verdict: 5500,
  opinion: 7000,
  long: 9000, // situation, debate, city, judge
};

// Smart models are tried first for at most SMART_MS; the fast pool gets the rest.
const SMART_MS = 5000;
const MIN_TRY_MS = 1500;
const HEDGE_MAX_MS = 4000;
const MAX_TRIES = 3; // requests per call, each on a different model when possible
// A model that answered 429 / 503 is skipped for a while.
const COOLDOWN_MS = { quota: 60000, overload: 15000 };

let client;
function getClient() {
  if (!process.env.GEMINI_API_KEY) throw new Error('missing GEMINI_API_KEY');
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

const list = (v) => String(v ?? '').split(',').map((s) => s.trim()).filter(Boolean);
// GEMINI_MODEL_FAST / GEMINI_MODEL_SMART (single model) still work and go first.
const fastModels = () => [...new Set([...list(process.env.GEMINI_MODEL_FAST), ...(list(process.env.GEMINI_MODELS_FAST).length ? list(process.env.GEMINI_MODELS_FAST) : DEFAULT_MODELS_FAST)])];
const smartModels = () => [...new Set([...list(process.env.GEMINI_MODEL_SMART), ...(list(process.env.GEMINI_MODELS_SMART).length ? list(process.env.GEMINI_MODELS_SMART) : DEFAULT_MODELS_SMART)])];

const errText = (err) => String(err?.message ?? err);
// Overload, quota, server errors and unknown models are worth a try on another model.
const isTransient = (err) => /\b(404|429|500|503)\b|RESOURCE_EXHAUSTED|UNAVAILABLE|NOT_FOUND|overloaded|high demand/i.test(errText(err));

const coolUntil = new Map(); // model -> timestamp
let turn = 0; // round-robin start, so consecutive calls start on different models

function cool(model, err) {
  const msg = errText(err);
  const ms = /\b429\b|RESOURCE_EXHAUSTED|quota/i.test(msg) ? COOLDOWN_MS.quota
    : /\b(404|503)\b|UNAVAILABLE|NOT_FOUND|overloaded|high demand/i.test(msg) ? COOLDOWN_MS.overload : 0;
  if (ms) coolUntil.set(model, Date.now() + ms);
}

// Next model of the pool not tried yet in this call: rested models first, in
// round-robin order; if all are cooling down, the one that rests soonest.
export function pickModel(pool, tried = new Set(), now = Date.now()) {
  const start = turn++ % pool.length;
  const order = pool.map((_, i) => pool[(start + i) % pool.length]).filter((m) => !tried.has(m));
  if (!order.length) return null;
  return order.find((m) => (coolUntil.get(m) ?? 0) <= now)
    ?? order.reduce((a, b) => ((coolUntil.get(a) ?? 0) <= (coolUntil.get(b) ?? 0) ? a : b));
}

// Structured-output call within one time budget. Returns parsed JSON.
// opts.smart: try one smart model first; the fast pool gets the rest.
export async function generateJson({ budgetMs, smart = false, ...opts }) {
  const deadline = Date.now() + budgetMs;
  const left = () => deadline - Date.now();
  const pool = fastModels();
  if (smart && left() > SMART_MS + MIN_TRY_MS) {
    const smartPool = smartModels().filter((m) => !pool.includes(m));
    const model = smartPool.length ? pickModel(smartPool) : null;
    if (model && (coolUntil.get(model) ?? 0) <= Date.now()) {
      try {
        return await generateOnce({ ...opts, model, timeoutMs: SMART_MS, thinkingLevel: 'LOW' });
      } catch (err) { cool(model, err); /* fall through to the fast pool */ }
    }
  }
  return raceFast(opts, pool, left, Math.min(HEDGE_MAX_MS, budgetMs / 2));
}

// Some requests hang until the timeout while an identical one answers in 2-3 s.
// So: if the first request has not answered after hedgeMs, or fails with a
// transient error, another one is sent on a different model; the first answer
// wins and the others are cancelled. At most MAX_TRIES requests per call.
function raceFast(opts, pool, left, hedgeMs) {
  const cancel = new AbortController();
  return new Promise((resolve, reject) => {
    let running = 0;
    let tries = 0;
    let lastErr = new Error('no time left');
    let hedge = null;
    const tried = new Set();
    const finish = (fn, v) => { clearTimeout(hedge); cancel.abort(); fn(v); };
    const launch = () => {
      if (tries >= MAX_TRIES || left() < MIN_TRY_MS) return false;
      // Once every model was tried, a retry may reuse one.
      const model = pickModel(pool, tried.size >= pool.length ? new Set() : tried);
      tried.add(model);
      tries++;
      running++;
      generateOnce({ ...opts, model, timeoutMs: left(), cancel: cancel.signal }).then(
        (v) => finish(resolve, v),
        (err) => {
          running--;
          lastErr = err;
          cool(model, err);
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
