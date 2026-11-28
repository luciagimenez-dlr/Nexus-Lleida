// POST /api/chat — one in-character reply of a citizen debating with the player.
import { generateJson, handle, DEFAULT_MODEL_FAST, TIMEOUT_MS } from './_gemini.js';
import { CHAT, CHAT_SCHEMA } from './_prompts.js';

export default handle((payload) =>
  generateJson({
    model: process.env.GEMINI_MODEL_FAST || DEFAULT_MODEL_FAST,
    systemInstruction: CHAT,
    payload,
    schema: CHAT_SCHEMA,
    timeoutMs: TIMEOUT_MS,
  }));
