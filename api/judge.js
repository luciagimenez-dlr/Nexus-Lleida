// POST /api/judge — single model call that scores a finished player/citizen chat.
// The bounded satisfaction delta is computed in src/engine/chat.js, not here.
import { generateJson, handle, DEFAULT_MODEL_FAST, DEBATE_TIMEOUT_MS } from './_gemini.js';
import { JUDGE, JUDGE_SCHEMA } from './_prompts.js';

export default handle((payload) =>
  generateJson({
    // Fast model: the smart one has a 20 requests/day free quota that the
    // situations and debates use up, which made every judgement fail (429).
    model: process.env.GEMINI_MODEL_FAST || DEFAULT_MODEL_FAST,
    systemInstruction: JUDGE,
    payload,
    schema: JUDGE_SCHEMA,
    timeoutMs: DEBATE_TIMEOUT_MS,
  }));
