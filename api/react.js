// POST /api/react — citizen reactions (fast model). Body: compact payload from src/ai/payload.js.
import { generateJson, handle, DEFAULT_MODEL_FAST } from './_gemini.js';
import { REACTIONS, REACTIONS_SCHEMA } from './_prompts.js';

// Up to 6 groups with a reason each: a bit more room than the 4 s default.
export const REACT_TIMEOUT_MS = 6500;

export default handle((payload) =>
  generateJson({
    model: process.env.GEMINI_MODEL_FAST || DEFAULT_MODEL_FAST,
    systemInstruction: REACTIONS,
    payload,
    schema: REACTIONS_SCHEMA,
    timeoutMs: REACT_TIMEOUT_MS,
  }),
);
