/**
 * ============================================================================
 *  ai/types.ts — the shared "contract" for every AI provider.
 * ============================================================================
 *
 *  THE BIG IDEA (this is the most important architecture concept in the app):
 *
 *  We never let the rest of the code talk to Claude (or OpenAI, or a mock)
 *  DIRECTLY. Instead, everything talks to an "AiProvider" — an object that
 *  promises to have a `generate()` function. Different providers (mock, Claude)
 *  each fulfill that promise in their own way.
 *
 *  This is called "programming to an interface." Because every provider looks
 *  the same from the outside, we can swap the real brain for a fake one (or
 *  swap Claude for OpenAI later) by changing ONE setting — no other code
 *  changes. This is exactly how professional apps stay flexible.
 * ============================================================================
 */

// One message in a conversation with the AI.
export type AiMessage = {
  role: "user" | "assistant";
  content: string;
};

// What you pass in when you ask the AI to write something.
export type GenerateInput = {
  // Optional "instructions" that set the AI's role/behavior (the system prompt).
  system?: string;
  // The actual question or task (the user prompt).
  prompt: string;
  // A safety cap on how long the answer can be.
  maxTokens?: number;
};

/**
 * The interface (the "contract"). ANY provider — mock or real — must provide:
 *   • name    → which provider this is ("mock" or "anthropic")
 *   • ready   → is it actually usable right now? (e.g. do we have an API key?)
 *   • generate() → take a prompt, return the AI's text answer
 */
export interface AiProvider {
  readonly name: string;
  readonly ready: boolean;
  generate(input: GenerateInput): Promise<string>;
}
