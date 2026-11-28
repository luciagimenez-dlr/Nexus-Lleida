// Tests never reach Gemini/ElevenLabs: any fetch fails, so every AI path
// falls back to the deterministic engine + local phrases.
import { vi, beforeEach } from 'vitest';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async (url) => {
    throw new Error(`Network disabled in tests: ${url}`);
  }));
});
