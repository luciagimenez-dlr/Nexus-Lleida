// POST /api/debate — 4-6 line debate between 2-3 extreme neighbours of the zone.
// Tries the smart model first; if it is slow or overloaded (503s are common on Flash),
// retries with the fast model so the debate stays AI-written within DEBATE_TIMEOUT_MS.
import { generateJson, handle, DEFAULT_MODEL_FAST, DEFAULT_MODEL_SMART } from './_gemini.js';
import { DEBATE, DEBATE_SCHEMA } from './_prompts.js';

const SMART_TIMEOUT_MS = 5000;
const FAST_TIMEOUT_MS = 3500; // 5 + 3.5 s stays under DEBATE_TIMEOUT_MS (9 s)

export default handle(async (payload) => {
  const call = (model, timeoutMs, thinkingLevel) =>
    generateJson({ model, systemInstruction: DEBATE, payload, schema: DEBATE_SCHEMA, timeoutMs, thinkingLevel });
  try {
    // LOW thinking: short creative text, keep latency down.
    return await call(process.env.GEMINI_MODEL_SMART || DEFAULT_MODEL_SMART, SMART_TIMEOUT_MS, 'LOW');
  } catch {
    return await call(process.env.GEMINI_MODEL_FAST || DEFAULT_MODEL_FAST, FAST_TIMEOUT_MS);
  }
});
