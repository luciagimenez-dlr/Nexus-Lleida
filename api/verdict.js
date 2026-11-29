// POST /api/verdict — one line per debate speaker reacting to the player's choice.
// Deltas come computed from src/engine/debate.js; Gemini only writes the text.
import { generateJson, handle, BUDGET } from './_gemini.js';
import { VERDICT, VERDICT_SCHEMA } from './_prompts.js';

export default handle((payload) => generateJson({
  systemInstruction: VERDICT,
  payload,
  schema: VERDICT_SCHEMA,
  budgetMs: BUDGET.verdict,
}));
