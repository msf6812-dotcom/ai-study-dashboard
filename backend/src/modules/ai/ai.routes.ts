/**
 * ============================================================================
 *  AI module — endpoints to check and use the AI Service Layer.
 * ============================================================================
 *
 *    GET  /api/ai/status → which provider is active, and is it ready?
 *    POST /api/ai/ask     → send a prompt, get the AI's answer back
 *
 *  Notice how little AI-specific code is here: we just ask the factory for the
 *  active provider and call generate(). The route has no idea whether it's
 *  talking to the mock or the real Claude. That's the whole point of the layer.
 * ============================================================================
 */

import { Router } from "express";
import { z } from "zod";
import { getAiProvider } from "../../ai/index.js";
import { getStyleInstruction } from "../writingProfile/writing.service.js";

export const aiRouter = Router();

// ---------------------------------------------------------------------------
//  GET /api/ai/status — report the active provider.
// ---------------------------------------------------------------------------
aiRouter.get("/status", (_req, res) => {
  const ai = getAiProvider();
  res.json({
    provider: ai.name, // "mock" or "anthropic"
    ready: ai.ready, // can it actually answer right now?
    model: process.env.ANTHROPIC_MODEL ?? null,
  });
});

// ---------------------------------------------------------------------------
//  POST /api/ai/ask — send a prompt, get an answer.
// ---------------------------------------------------------------------------
const AskSchema = z.object({
  prompt: z.string().trim().min(1, "Please type a question").max(4000),
});

aiRouter.post("/ask", async (req, res) => {
  // Validate the incoming request first (Zod, same pattern as everywhere).
  const parsed = AskSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid request",
      issues: parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
  }

  try {
    const ai = getAiProvider();
    const styleNote = await getStyleInstruction(); // adapt to the student's writing
    const reply = await ai.generate({
      // A gentle system prompt that keeps the AI in "coach" mode.
      system:
        "You are a friendly, encouraging study coach for a 9th-grade student. " +
        "Explain things simply and clearly. Help the student learn — never do " +
        "their assignment for them." +
        (styleNote ? ` ${styleNote}` : ""),
      prompt: parsed.data.prompt,
      maxTokens: 1024,
    });

    res.json({ reply, provider: ai.name });
  } catch (err) {
    console.error("POST /api/ai/ask failed:", err);
    res.status(500).json({
      error:
        err instanceof Error ? err.message : "The AI could not answer right now.",
    });
  }
});
