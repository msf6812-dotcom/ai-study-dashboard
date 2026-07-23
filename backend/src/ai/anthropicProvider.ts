/**
 * ============================================================================
 *  ai/anthropicProvider.ts — the REAL Claude AI.
 * ============================================================================
 *
 *  This provider sends the prompt to Anthropic's Claude model over the internet
 *  and returns Claude's real answer. It only works when a valid API key is set
 *  in the .env file (ANTHROPIC_API_KEY).
 *
 *  It fulfills the exact same AiProvider contract as the mock, so switching
 *  between them is just a settings change — no other code has to change.
 * ============================================================================
 */

import Anthropic from "@anthropic-ai/sdk";
import type { AiProvider, GenerateInput } from "./types.js";

export class AnthropicProvider implements AiProvider {
  readonly name = "anthropic";
  readonly ready: boolean;

  private client: Anthropic | null = null;
  private model: string;

  constructor(apiKey: string | undefined, model: string) {
    this.model = model;
    // We're only "ready" if an API key was actually provided.
    this.ready = Boolean(apiKey && apiKey.trim().length > 0);
    if (this.ready) {
      // Create the Claude client once and reuse it.
      this.client = new Anthropic({ apiKey });
    }
  }

  async generate({ system, prompt, maxTokens }: GenerateInput): Promise<string> {
    if (!this.client) {
      throw new Error(
        "Anthropic provider is not configured — set ANTHROPIC_API_KEY in backend/.env"
      );
    }

    // Ask Claude. This is the actual network call to Anthropic.
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: maxTokens ?? 1024,
      // "system" sets Claude's role/behavior for this request.
      ...(system ? { system } : {}),
      messages: [{ role: "user", content: prompt }],
    });

    // Claude's answer comes back as a list of "content blocks". We want the
    // text blocks joined together into one string.
    const text = response.content
      .filter((block) => block.type === "text")
      .map((block) => (block as { text: string }).text)
      .join("\n")
      .trim();

    return text || "(Claude returned an empty response.)";
  }
}
