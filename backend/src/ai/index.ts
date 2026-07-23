/**
 * ============================================================================
 *  ai/index.ts — the "factory" that decides WHICH AI brain to use.
 * ============================================================================
 *
 *  Reads AI_PROVIDER from the .env file and returns the matching provider:
 *    • "mock"      → MockProvider (free, no key)
 *    • "anthropic" → AnthropicProvider (real Claude, needs a key)
 *
 *  SAFETY NET: if you choose "anthropic" but haven't added a key yet, we
 *  automatically fall back to the mock so the app keeps working instead of
 *  crashing. We print a clear warning so you know why.
 *
 *  The rest of the app just calls getAiProvider() and uses whatever comes back
 *  — it never needs to know which brain is active.
 * ============================================================================
 */

import type { AiProvider } from "./types.js";
import { MockProvider } from "./mockProvider.js";
import { AnthropicProvider } from "./anthropicProvider.js";

// We build the provider once and reuse it (another "singleton").
let provider: AiProvider | null = null;

export function getAiProvider(): AiProvider {
  if (provider) return provider;

  const choice = (process.env.AI_PROVIDER ?? "mock").toLowerCase();
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const model = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-5";

  if (choice === "anthropic") {
    const anthropic = new AnthropicProvider(apiKey, model);
    if (anthropic.ready) {
      console.log(`🤖 AI provider: Anthropic Claude (model: ${model})`);
      provider = anthropic;
    } else {
      // Chose Claude but no key — fall back so nothing breaks.
      console.warn(
        "⚠️  AI_PROVIDER=anthropic but no ANTHROPIC_API_KEY found. " +
          "Falling back to free MOCK mode. Add a key to backend/.env to enable real Claude."
      );
      provider = new MockProvider();
    }
  } else {
    console.log("🤖 AI provider: Mock (free, offline)");
    provider = new MockProvider();
  }

  return provider;
}

// Re-export the types so other files can import everything from "../ai/index.js".
export type { AiProvider, GenerateInput, AiMessage } from "./types.js";
