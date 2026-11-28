// POST /api/react — citizen reactions (fast model). Body: compact payload from src/ai/payload.js.
import { generateJson, handle, DEFAULT_MODEL_FAST } from './_gemini.js';
import { REACTIONS, REACTIONS_SCHEMA } from './_prompts.js';

export default handle((payload) =>
  generateJson({
    model: process.env.GEMINI_MODEL_FAST || DEFAULT_MODEL_FAST,
    systemInstruction: REACTIONS,
    payload,
    schema: REACTIONS_SCHEMA,
  }),
);
