/**
 * ============================================================================
 *  Assignment module — the API for creating & managing assignments.
 * ============================================================================
 *
 *  Endpoints:
 *    GET    /api/assignments        → list all assignments (newest-ish first)
 *    GET    /api/assignments/:id     → get one assignment
 *    POST   /api/assignments        → create a new assignment (Zod-validated)
 *    PATCH  /api/assignments/:id     → update parts of one (status, grades, …)
 *    DELETE /api/assignments/:id     → delete one
 *
 *  "CRUD" = Create, Read, Update, Delete — the four basic things you can do to
 *  data. Almost every app is built out of CRUD operations like these.
 * ============================================================================
 */

import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db.js";

export const assignmentRouter = Router();

// ---------------------------------------------------------------------------
//  Allowed values (shared so the whole app agrees on the same options).
// ---------------------------------------------------------------------------
export const ASSIGNMENT_TYPES = [
  "Essay",
  "Lab Report",
  "Presentation",
  "Project",
  "Worksheet",
  "Quiz/Test",
  "Reading",
  "Other",
] as const;

export const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;

export const STATUSES = [
  "Not Started",
  "In Progress",
  "Waiting for Review",
  "Ready to Submit",
  "Completed",
] as const;

// ---------------------------------------------------------------------------
//  Validation rules.
// ---------------------------------------------------------------------------

// When CREATING: only the title is truly required. Everything else has a
// sensible default, so the form is quick to fill in.
const CreateAssignmentSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  subject: z.string().trim().max(60).default("General"),
  teacher: z.string().trim().max(60).default(""),
  type: z.enum(ASSIGNMENT_TYPES).default("Other"),
  // Dates arrive as text (ISO string). z.coerce.date() turns text into a Date.
  dueDate: z.coerce.date().optional(),
  difficulty: z.enum(DIFFICULTIES).default("Medium"),
  estimatedMinutes: z.number().int().min(0).max(100000).optional(),
  targetGrade: z.number().int().min(0).max(100).optional(),
  instructions: z.string().max(20000).default(""),
  rubric: z.string().max(20000).default(""),
  notes: z.string().max(20000).default(""),
});

// When UPDATING: every field is optional (send only what changed). We also
// allow updating progress-only fields like status / predictedGrade / actualGrade.
const UpdateAssignmentSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    subject: z.string().trim().max(60),
    teacher: z.string().trim().max(60),
    type: z.enum(ASSIGNMENT_TYPES),
    dueDate: z.coerce.date().nullable(), // null = clear the due date
    difficulty: z.enum(DIFFICULTIES),
    estimatedMinutes: z.number().int().min(0).max(100000).nullable(),
    targetGrade: z.number().int().min(0).max(100).nullable(),
    predictedGrade: z.number().int().min(0).max(100).nullable(),
    actualGrade: z.number().int().min(0).max(100).nullable(),
    instructions: z.string().max(20000),
    rubric: z.string().max(20000),
    notes: z.string().max(20000),
    status: z.enum(STATUSES),
  })
  .partial();

// ---------------------------------------------------------------------------
//  Helper: shape a database row into the JSON the frontend expects.
//  (Mainly: turn Date objects into ISO text strings, or null.)
// ---------------------------------------------------------------------------
type AssignmentRow = Awaited<
  ReturnType<typeof prisma.assignment.findFirstOrThrow>
>;

function toApiShape(a: AssignmentRow) {
  return {
    id: a.id,
    title: a.title,
    subject: a.subject,
    teacher: a.teacher,
    type: a.type,
    dueDate: a.dueDate ? a.dueDate.toISOString() : null,
    difficulty: a.difficulty,
    estimatedMinutes: a.estimatedMinutes,
    targetGrade: a.targetGrade,
    predictedGrade: a.predictedGrade,
    actualGrade: a.actualGrade,
    instructions: a.instructions,
    rubric: a.rubric,
    notes: a.notes,
    status: a.status,
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  };
}

// Turn a Zod error into simple { field, message } pairs for the frontend.
function zodIssues(error: z.ZodError) {
  return error.issues.map((i) => ({
    field: i.path.join("."),
    message: i.message,
  }));
}

// ---------------------------------------------------------------------------
//  GET /api/assignments — list them all.
// ---------------------------------------------------------------------------
assignmentRouter.get("/", async (_req, res) => {
  try {
    const rows = await prisma.assignment.findMany({
      orderBy: { createdAt: "desc" }, // newest created first
    });
    res.json(rows.map(toApiShape));
  } catch (err) {
    console.error("GET /api/assignments failed:", err);
    res.status(500).json({ error: "Could not load assignments" });
  }
});

// ---------------------------------------------------------------------------
//  GET /api/assignments/:id — one assignment.
// ---------------------------------------------------------------------------
assignmentRouter.get("/:id", async (req, res) => {
  try {
    const row = await prisma.assignment.findUnique({
      where: { id: req.params.id },
    });
    if (!row) return res.status(404).json({ error: "Assignment not found" });
    res.json(toApiShape(row));
  } catch (err) {
    console.error("GET /api/assignments/:id failed:", err);
    res.status(500).json({ error: "Could not load assignment" });
  }
});

// ---------------------------------------------------------------------------
//  POST /api/assignments — create one.
// ---------------------------------------------------------------------------
assignmentRouter.post("/", async (req, res) => {
  try {
    const parsed = CreateAssignmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: "Invalid assignment", issues: zodIssues(parsed.error) });
    }

    const created = await prisma.assignment.create({ data: parsed.data });
    res.status(201).json(toApiShape(created)); // 201 = "Created"
  } catch (err) {
    console.error("POST /api/assignments failed:", err);
    res.status(500).json({ error: "Could not create assignment" });
  }
});

// ---------------------------------------------------------------------------
//  PATCH /api/assignments/:id — update parts of one.
//  (PATCH means "change some fields", vs PUT which means "replace everything".)
// ---------------------------------------------------------------------------
assignmentRouter.patch("/:id", async (req, res) => {
  try {
    const parsed = UpdateAssignmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: "Invalid update", issues: zodIssues(parsed.error) });
    }

    // Make sure it exists first (nicer 404 than a raw Prisma crash).
    const exists = await prisma.assignment.findUnique({
      where: { id: req.params.id },
    });
    if (!exists) return res.status(404).json({ error: "Assignment not found" });

    const updated = await prisma.assignment.update({
      where: { id: req.params.id },
      data: parsed.data,
    });
    res.json(toApiShape(updated));
  } catch (err) {
    console.error("PATCH /api/assignments/:id failed:", err);
    res.status(500).json({ error: "Could not update assignment" });
  }
});

// ---------------------------------------------------------------------------
//  DELETE /api/assignments/:id — remove one.
// ---------------------------------------------------------------------------
assignmentRouter.delete("/:id", async (req, res) => {
  try {
    const exists = await prisma.assignment.findUnique({
      where: { id: req.params.id },
    });
    if (!exists) return res.status(404).json({ error: "Assignment not found" });

    await prisma.assignment.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/assignments/:id failed:", err);
    res.status(500).json({ error: "Could not delete assignment" });
  }
});
