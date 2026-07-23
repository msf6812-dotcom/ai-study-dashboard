/**
 * ============================================================================
 *  ai/mockProvider.ts — a FREE, offline "pretend AI".
 * ============================================================================
 *
 *  This provider doesn't call any real AI. It looks at the prompt, notices a
 *  few keywords, and returns a sensible, helpful-sounding answer. That's enough
 *  to build and demo the entire app with ZERO cost and ZERO setup.
 *
 *  Later phases (Coach, Parser…) will send structured prompts here, and the
 *  mock will return structured-looking replies so the UI can be built and
 *  tested before the real Claude key is ever added.
 *
 *  It fulfills the SAME AiProvider contract as the real Claude provider, so
 *  the rest of the app can't tell the difference.
 * ============================================================================
 */

import type { AiProvider, GenerateInput } from "./types.js";

export class MockProvider implements AiProvider {
  readonly name = "mock";
  readonly ready = true; // always usable — nothing to configure

  async generate({ prompt }: GenerateInput): Promise<string> {
    // Tiny bit of realism: pretend the AI "thought" for a moment.
    await new Promise((resolve) => setTimeout(resolve, 300));

    const text = prompt.toLowerCase();

    // Very simple keyword matching so the mock feels responsive.
    if (text.includes("explain")) {
      return [
        "Here's the simple version:",
        "",
        "1. First, figure out exactly what the task is asking for.",
        "2. Break it into small steps you can finish one at a time.",
        "3. Do the easiest step first to build momentum.",
        "",
        "(This is a MOCK AI response — add a Claude API key to get real, personalized help.)",
      ].join("\n");
    }

    if (text.includes("plan") || text.includes("schedule")) {
      return [
        "Suggested study plan:",
        "",
        "• Day 1: Read the instructions and gather what you need.",
        "• Day 2: Do a rough first draft or outline.",
        "• Day 3: Improve it and check it against the rubric.",
        "",
        "(This is a MOCK AI response — the real Claude will tailor this to your assignment.)",
      ].join("\n");
    }

    // Default fallback answer.
    return [
      "I'm your study coach (running in free MOCK mode right now).",
      "",
      `You asked: "${prompt}"`,
      "",
      "Once a Claude API key is added, I'll give real, personalized coaching. " +
        "For now, this proves the AI Service Layer is wired up correctly end-to-end. ✅",
    ].join("\n");
  }
}
