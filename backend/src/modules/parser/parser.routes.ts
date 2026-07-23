/**
 * ============================================================================
 *  Parser module — API for turning messy text into structured data.
 * ============================================================================
 *
 *    POST /api/parser/parse  { text }  →  structured ParsedAssignment
 *
 *  The heavy lifting lives in parser.service.ts. This route just validates the
 *  incoming text and returns the parsed result. Keeping the "brain" (service)
 *  separate from the "door" (route) is a clean-architecture habit.
 * ============================================================================
 */

import { Router } from "express";
import { z } from "zod";
import { parseAssignment } from "./parser.service.js";

export const parserRouter = Router();

const ParseSchema = z.object({
  text: z.string().trim().min(1, "Please paste some instructions").max(20000),
});

parserRouter.post("/parse", (req, res) => {
  const parsed = ParseSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid input",
      issues: parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
  }

  // Run the NLP engine and return the structured result.
  const result = parseAssignment(parsed.data.text);
  res.json(result);
});
