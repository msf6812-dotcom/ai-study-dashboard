/**
 * ============================================================================
 *  Revision module — the "Revision Coach" endpoint.
 * ============================================================================
 *
 *    POST /api/assignments/:id/revision  { draft }  → a RevisionPlan
 *
 *  Guides the student on how to improve their draft to reach their target
 *  grade — without ever rewriting it for them.
 * ============================================================================
 */

import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db.js";
import { getRevisionPlan } from "./revision.service.js";

export const revisionRouter = Router();

const Schema = z.object({
  draft: z.string().trim().min(1, "Paste your draft first").max(50000),
});

revisionRouter.post("/assignments/:id/revision", async (req, res) => {
  const parsed = Schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid draft" });
  }

  try {
    const assignment = await prisma.assignment.findUnique({
      where: { id: req.params.id },
    });
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    const plan = await getRevisionPlan(parsed.data.draft, {
      type: assignment.type,
      rubric: assignment.rubric,
      targetGrade: assignment.targetGrade,
    });

    // Keep the predicted grade in sync with the current estimate.
    await prisma.assignment.update({
      where: { id: assignment.id },
      data: { predictedGrade: plan.currentGrade },
    });

    res.json(plan);
  } catch (err) {
    console.error("POST revision failed:", err);
    res.status(500).json({ error: "Could not build a revision plan right now." });
  }
});
