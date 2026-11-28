// POST /api/city — "Què es diu a la ciutat" (smart model, only when the panel is opened).
// Falls back to the fast model if the smart one is slow or overloaded.
import { generateJson, handle, DEFAULT_MODEL_FAST, DEFAULT_MODEL_SMART } from './_gemini.js';
import { CITY, CITY_SCHEMA } from './_prompts.js';

export default handle(async (payload) => {
  const call = (model, timeoutMs, thinkingLevel) =>
    generateJson({ model, systemInstruction: CITY, payload, schema: CITY_SCHEMA, timeoutMs, thinkingLevel });
  try {
    return await call(process.env.GEMINI_MODEL_SMART || DEFAULT_MODEL_SMART, 5000, 'LOW');
  } catch {
    return await call(process.env.GEMINI_MODEL_FAST || DEFAULT_MODEL_FAST, 3500);
  }
});
