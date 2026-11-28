// POST /api/judge — single smart-model call that scores a finished player/citizen chat.
// The bounded satisfaction delta is computed in src/engine/chat.js, not here.
import { generateJson, handle, DEFAULT_MODEL_SMART, DEBATE_TIMEOUT_MS } from './_gemini.js';
import { JUDGE, JUDGE_SCHEMA } from './_prompts.js';

export default handle((payload) =>
  generateJson({
    model: process.env.GEMINI_MODEL_SMART || DEFAULT_MODEL_SMART,
    systemInstruction: JUDGE,
    payload,
    schema: JUDGE_SCHEMA,
    timeoutMs: DEBATE_TIMEOUT_MS,
    thinkingLevel: 'LOW',
  }));
