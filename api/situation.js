// POST /api/situation — 4-6 line street argument that opens a situation event.
// Same model fallback as /api/debate (smart, then fast) within DEBATE_TIMEOUT_MS.
import { generateJson, handle, DEFAULT_MODEL_FAST, DEFAULT_MODEL_SMART } from './_gemini.js';
import { SITUATION, DEBATE_SCHEMA } from './_prompts.js';

const SMART_TIMEOUT_MS = 5000;
const FAST_TIMEOUT_MS = 3500;

export default handle(async (payload) => {
  const call = (model, timeoutMs, thinkingLevel) =>
    generateJson({ model, systemInstruction: SITUATION, payload, schema: DEBATE_SCHEMA, timeoutMs, thinkingLevel });
  try {
    return await call(process.env.GEMINI_MODEL_SMART || DEFAULT_MODEL_SMART, SMART_TIMEOUT_MS, 'LOW');
  } catch {
    return await call(process.env.GEMINI_MODEL_FAST || DEFAULT_MODEL_FAST, FAST_TIMEOUT_MS);
  }
});
