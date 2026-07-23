/**
 * ============================================================================
 *  Review module — the "Review my draft" endpoint.
 * ============================================================================
 *
 *    POST /api/assignments/:id/review  { draft }  → a DraftReview
 *
 *  After reviewing, we SAVE the estimated grade onto the assignment as its
 *  "predictedGrade", so the Grade Planner and dashboard card can show it.
 * ============================================================================
 */

import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db.js";
import { getReview } from "./review.service.js";

export const reviewRouter = Router();

const ReviewSchema = z.object({
  draft: z.string().trim().min(1, "Paste your draft first").max(50000),
});

reviewRouter.post("/assignments/:id/review", async (req, res) => {
  const parsed = ReviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid draft",
      issues: parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
  }

  try {
    const assignment = await prisma.assignment.findUnique({
      where: { id: req.params.id },
    });
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    const review = await getReview(parsed.data.draft, {
      type: assignment.type,
      rubric: assignment.rubric,
      targetGrade: assignment.targetGrade,
    });

    // Remember the prediction on the assignment.
    await prisma.assignment.update({
      where: { id: assignment.id },
      data: { predictedGrade: review.estimatedGrade },
    });

    res.json(review);
  } catch (err) {
    console.error("POST review failed:", err);
    res.status(500).json({ error: "Could not review the draft right now." });
  }
});
