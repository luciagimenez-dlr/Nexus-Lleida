// POST /api/react — citizen reactions: branch, need, reason and line for every affected group.
import { generateJson, handle, BUDGET } from './_gemini.js';
import { REACTIONS, REACTIONS_SCHEMA } from './_prompts.js';

export default handle((payload) => generateJson({
  systemInstruction: REACTIONS,
  payload,
  schema: REACTIONS_SCHEMA,
  budgetMs: BUDGET.react,
}));
