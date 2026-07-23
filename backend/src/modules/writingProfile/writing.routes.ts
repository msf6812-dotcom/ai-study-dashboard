/**
 * ============================================================================
 *  Writing Profile module — manage samples & the computed profile.
 * ============================================================================
 *
 *    GET    /api/writing/profile        → the computed writing profile
 *    GET    /api/writing/samples        → list the student's samples
 *    POST   /api/writing/samples        → add a sample (then re-analyze)
 *    DELETE /api/writing/samples/:id     → remove a sample (then re-analyze)
 * ============================================================================
 */

import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db.js";
import { recomputeProfile } from "./writing.service.js";

export const writingRouter = Router();

// Shape the profile row for the frontend.
function profileShape(p: {
  avgSentenceLength: number;
  avgWordLength: number;
  vocabularyRichness: number;
  readingLevel: number;
  avgParagraphSentences: number;
  tone: string;
  styleSummary: string;
  sampleCount: number;
  wordsAnalyzed: number;
}) {
  return {
    avgSentenceLength: p.avgSentenceLength,
    avgWordLength: p.avgWordLength,
    vocabularyRichness: p.vocabularyRichness,
    readingLevel: p.readingLevel,
    avgParagraphSentences: p.avgParagraphSentences,
    tone: p.tone,
    styleSummary: p.styleSummary,
    sampleCount: p.sampleCount,
    wordsAnalyzed: p.wordsAnalyzed,
  };
}

// GET the profile (creating an empty one if needed).
writingRouter.get("/profile", async (_req, res) => {
  try {
    const p = await prisma.writingProfile.upsert({
      where: { id: "me" },
      update: {},
      create: { id: "me" },
    });
    res.json(profileShape(p));
  } catch (err) {
    console.error("GET writing profile failed:", err);
    res.status(500).json({ error: "Could not load writing profile" });
  }
});

// GET all samples.
writingRouter.get("/samples", async (_req, res) => {
  try {
    const samples = await prisma.writingSample.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.json(
      samples.map((s) => ({
        id: s.id,
        title: s.title,
        // send a short preview + the length, not necessarily the whole thing
        preview: s.text.slice(0, 200),
        wordCount: (s.text.match(/[A-Za-z']+/g) ?? []).length,
        createdAt: s.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    console.error("GET samples failed:", err);
    res.status(500).json({ error: "Could not load samples" });
  }
});

// POST a new sample, then recompute the profile.
const AddSchema = z.object({
  title: z.string().trim().max(80).optional(),
  text: z.string().trim().min(20, "Write at least a few sentences").max(50000),
});

writingRouter.post("/samples", async (req, res) => {
  const parsed = AddSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid sample",
      issues: parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
  }
  try {
    await prisma.writingSample.create({
      data: {
        title: parsed.data.title || "Untitled",
        text: parsed.data.text,
      },
    });
    const profile = await recomputeProfile();
    res.status(201).json(profileShape(profile));
  } catch (err) {
    console.error("POST sample failed:", err);
    res.status(500).json({ error: "Could not save sample" });
  }
});

// DELETE a sample, then recompute.
writingRouter.delete("/samples/:id", async (req, res) => {
  try {
    await prisma.writingSample.delete({ where: { id: req.params.id } });
    const profile = await recomputeProfile();
    res.json(profileShape(profile));
  } catch (err) {
    console.error("DELETE sample failed:", err);
    res.status(404).json({ error: "Sample not found" });
  }
});
