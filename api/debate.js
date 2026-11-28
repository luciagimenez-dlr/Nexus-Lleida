// POST /api/debate — 4-line debate between the two extreme profiles (smart model).
import { generateJson, handle } from './_gemini.js';
import { DEBATE, DEBATE_SCHEMA } from './_prompts.js';

export default handle((payload) =>
  generateJson({
    model: process.env.GEMINI_MODEL_SMART,
    systemInstruction: DEBATE,
    payload,
    schema: DEBATE_SCHEMA,
  }),
);
