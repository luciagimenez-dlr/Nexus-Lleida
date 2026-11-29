// POST /api/city — 2 sentences of "Què ha passat" (only when a decision report is opened).
import { generateJson, handle, BUDGET } from './_gemini.js';
import { CITY, CITY_SCHEMA } from './_prompts.js';

export default handle((payload) => generateJson({
  systemInstruction: CITY,
  payload,
  schema: CITY_SCHEMA,
  budgetMs: BUDGET.long,
  smart: true,
}));
