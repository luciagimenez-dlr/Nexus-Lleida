// POST /api/debate — 4-6 line debate between 2-3 extreme neighbours of the zone.
import { generateJson, handle, BUDGET } from './_gemini.js';
import { DEBATE, DEBATE_SCHEMA } from './_prompts.js';

export default handle((payload) => generateJson({
  systemInstruction: DEBATE,
  payload,
  schema: DEBATE_SCHEMA,
  budgetMs: BUDGET.long,
  smart: true,
}));
