// POST /api/chat — one in-character reply of a citizen talking with the player.
import { generateJson, handle, BUDGET } from './_gemini.js';
import { CHAT, CHAT_SCHEMA } from './_prompts.js';

export default handle((payload) => generateJson({
  systemInstruction: CHAT,
  payload,
  schema: CHAT_SCHEMA,
  budgetMs: BUDGET.chat,
}));
