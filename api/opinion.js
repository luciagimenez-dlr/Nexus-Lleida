// POST /api/opinion — one call per opinion round with all pending decisions (fast model).
import { generateJson, handle, DEFAULT_MODEL_FAST } from './_gemini.js';
import { OPINION, OPINION_SCHEMA } from './_prompts.js';

export default handle((payload) =>
  generateJson({
    model: process.env.GEMINI_MODEL_FAST || DEFAULT_MODEL_FAST,
    systemInstruction: OPINION,
    payload,
    schema: OPINION_SCHEMA,
    timeoutMs: 7000,
  }),
);
