// Shared Gemini helpers for the serverless functions (files starting with _ are not routes).
import { GoogleGenAI } from '@google/genai';

export const TIMEOUT_MS = 4000;

// Defaults picked for the free-tier quotas; override in .env.
// Fast: 15 RPM / 500 RPD (one call per turn). Smart: 5 RPM / 20 RPD (debate only on polarization).
export const DEFAULT_MODEL_FAST = 'gemini-3.5-flash-lite';
export const DEFAULT_MODEL_SMART = 'gemini-3.8-flash';
// The debate is requested after reactions are on screen, so it can wait longer.
// Stays under the 10 s default limit of serverless functions.
export const DEBATE_TIMEOUT_MS = 9000;

let client;
function getClient() {
  if (!process.env.GEMINI_API_KEY) throw new Error('missing GEMINI_API_KEY');
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

const fastModel = () => process.env.GEMINI_MODEL_FAST || DEFAULT_MODEL_FAST;
const isQuota = (err) => /\b429\b|quota|RESOURCE_EXHAUSTED/i.test(String(err?.message ?? err));

// Structured-output call with a hard timeout. Returns parsed JSON.
// If a non-fast model is out of quota, retries once with the fast model.
export async function generateJson(opts) {
  try {
    return await generateOnce(opts);
  } catch (err) {
    if (!isQuota(err) || opts.model === fastModel()) throw err;
    return generateOnce({ ...opts, model: fastModel(), thinkingLevel: undefined });
  }
}

async function generateOnce({ model, systemInstruction, payload, schema, timeoutMs = TIMEOUT_MS, thinkingLevel }) {
  if (!model) throw new Error('missing model env var');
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
        abortSignal: ctrl.signal,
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
      const status = err.name === 'AbortError' || /abort/i.test(err.message) ? 504 : 502;
      sendJson(res, status, { error: String(err.message ?? err) });
    }
  };
}
