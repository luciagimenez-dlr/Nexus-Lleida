// POST /api/judge — scores a finished player/citizen chat.
// The bounded satisfaction delta is computed in src/engine/chat.js, not here.
import { generateJson, handle, BUDGET } from './_gemini.js';
import { JUDGE, JUDGE_SCHEMA } from './_prompts.js';

export default handle((payload) => generateJson({
  systemInstruction: JUDGE,
  payload,
  schema: JUDGE_SCHEMA,
  budgetMs: BUDGET.long,
}));
