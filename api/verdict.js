// POST /api/verdict — two-line reaction of the debate's extremes to the player's choice.
// Deltas come computed from src/engine/debate.js; Gemini only writes the text.
import { generateJson, handle, DEFAULT_MODEL_FAST } from './_gemini.js';
import { VERDICT, VERDICT_SCHEMA } from './_prompts.js';

export default handle((payload) =>
  generateJson({
    model: process.env.GEMINI_MODEL_FAST || DEFAULT_MODEL_FAST,
    systemInstruction: VERDICT,
    payload,
    schema: VERDICT_SCHEMA,
    timeoutMs: 3500,
  }));
