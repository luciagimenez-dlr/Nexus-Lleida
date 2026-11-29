// POST /api/situation — 4-6 line street argument that opens a situation event.
import { generateJson, handle, BUDGET } from './_gemini.js';
import { SITUATION, DEBATE_SCHEMA } from './_prompts.js';

export default handle((payload) => generateJson({
  systemInstruction: SITUATION,
  payload,
  schema: DEBATE_SCHEMA,
  budgetMs: BUDGET.long,
  smart: true,
}));
