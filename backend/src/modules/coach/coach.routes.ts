/**
 * ============================================================================
 *  Coach module — the "Coach Me" endpoint.
 * ============================================================================
 *
 *    POST /api/assignments/:id/coach → generate a full study plan
 *
 *  It loads the assignment AND the student's profile (so the coaching can be
 *  tailored), then hands both to the coach service.
 * ============================================================================
 */

import { Router } from "express";
import { prisma } from "../../db.js";
import { getCoaching } from "./coach.service.js";

export const coachRouter = Router();

coachRouter.post("/assignments/:id/coach", async (req, res) => {
  try {
    const assignment = await prisma.assignment.findUnique({
      where: { id: req.params.id },
    });
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    // Load the student's profile (create default if it doesn't exist yet).
    const profile = await prisma.studentProfile.upsert({
      where: { id: "me" },
      update: {},
      create: { id: "me" },
    });

    const coaching = await getCoaching(assignment, {
      gradeLevel: profile.gradeLevel,
      learningLevel: profile.learningLevel,
      // stored as comma-separated text → turn back into an array
      explanationStyles: profile.explanationStyles.split(",").filter(Boolean),
    });

    res.json(coaching);
  } catch (err) {
    console.error("POST coach failed:", err);
    res.status(500).json({ error: "The coach could not respond right now." });
  }
});
