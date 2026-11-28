// Shared Gemini helpers for the serverless functions (files starting with _ are not routes).
import { GoogleGenAI } from '@google/genai';

export const TIMEOUT_MS = 4000;

let client;
function getClient() {
  if (!process.env.GEMINI_API_KEY) throw new Error('missing GEMINI_API_KEY');
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return client;
}

// Structured-output call with a hard timeout. Returns parsed JSON.
export async function generateJson({ model, systemInstruction, payload, schema, timeoutMs = TIMEOUT_MS }) {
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
