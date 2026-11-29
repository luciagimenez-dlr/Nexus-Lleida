// POST /api/opinion — one call per opinion round with all pending decisions.
import { generateJson, handle, BUDGET } from './_gemini.js';
import { OPINION, OPINION_SCHEMA } from './_prompts.js';

export default handle((payload) => generateJson({
  systemInstruction: OPINION,
  payload,
  schema: OPINION_SCHEMA,
  budgetMs: BUDGET.opinion,
}));
