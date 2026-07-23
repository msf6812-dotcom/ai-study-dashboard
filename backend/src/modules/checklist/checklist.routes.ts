/**
 * ============================================================================
 *  Checklist module — API for an assignment's checklist.
 * ============================================================================
 *
 *    GET    /api/assignments/:id/checklist          → list items
 *    POST   /api/assignments/:id/checklist/generate → build from rubric OR type
 *    POST   /api/assignments/:id/checklist          → add one manual item
 *    PATCH  /api/checklist/:itemId                   → toggle done / edit text
 *    DELETE /api/checklist/:itemId                   → remove one item
 *
 *  The "brain" (parsing/generating) lives in rubric.service.ts. These routes
 *  just save/read the results from the database.
 * ============================================================================
 */

import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db.js";
import { buildChecklist } from "../rubric/rubric.service.js";

export const checklistRouter = Router();

// Shape a database row into clean JSON for the frontend.
function toApiShape(row: {
  id: string;
  text: string;
  points: number | null;
  done: boolean;
  order: number;
  source: string;
}) {
  return {
    id: row.id,
    text: row.text,
    points: row.points,
    done: row.done,
    order: row.order,
    source: row.source,
  };
}

// ---------------------------------------------------------------------------
//  GET /api/assignments/:id/checklist
// ---------------------------------------------------------------------------
checklistRouter.get("/assignments/:id/checklist", async (req, res) => {
  try {
    const items = await prisma.checklistItem.findMany({
      where: { assignmentId: req.params.id },
      orderBy: { order: "asc" },
    });
    res.json(items.map(toApiShape));
  } catch (err) {
    console.error("GET checklist failed:", err);
    res.status(500).json({ error: "Could not load checklist" });
  }
});

// ---------------------------------------------------------------------------
//  POST /api/assignments/:id/checklist/generate
//  Builds a fresh checklist (from the rubric if there is one, otherwise from
//  the assignment type + target grade) and REPLACES the current one.
// ---------------------------------------------------------------------------
checklistRouter.post("/assignments/:id/checklist/generate", async (req, res) => {
  try {
    const assignment = await prisma.assignment.findUnique({
      where: { id: req.params.id },
    });
    if (!assignment) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    // Decide the checklist contents.
    const { items, usedRubric } = buildChecklist({
      rubric: assignment.rubric,
      type: assignment.type,
      targetGrade: assignment.targetGrade,
    });

    // Replace any existing items with the fresh list (in one transaction so it's
    // all-or-nothing — either both steps happen, or neither does).
    await prisma.$transaction([
      prisma.checklistItem.deleteMany({
        where: { assignmentId: assignment.id },
      }),
      prisma.checklistItem.createMany({
        data: items.map((item, index) => ({
          assignmentId: assignment.id,
          text: item.text,
          points: item.points,
          source: item.source,
          order: index,
        })),
      }),
    ]);

    const saved = await prisma.checklistItem.findMany({
      where: { assignmentId: assignment.id },
      orderBy: { order: "asc" },
    });
    res.json({ items: saved.map(toApiShape), usedRubric });
  } catch (err) {
    console.error("POST generate checklist failed:", err);
    res.status(500).json({ error: "Could not generate checklist" });
  }
});

// ---------------------------------------------------------------------------
//  POST /api/assignments/:id/checklist  — add one manual item at the end.
// ---------------------------------------------------------------------------
const AddSchema = z.object({
  text: z.string().trim().min(1, "Item can't be empty").max(300),
});

checklistRouter.post("/assignments/:id/checklist", async (req, res) => {
  const parsed = AddSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid item" });
  }
  try {
    // Put the new item after the current last one.
    const count = await prisma.checklistItem.count({
      where: { assignmentId: req.params.id },
    });
    const item = await prisma.checklistItem.create({
      data: {
        assignmentId: req.params.id,
        text: parsed.data.text,
        source: "manual",
        order: count,
      },
    });
    res.status(201).json(toApiShape(item));
  } catch (err) {
    console.error("POST add checklist item failed:", err);
    res.status(500).json({ error: "Could not add item" });
  }
});

// ---------------------------------------------------------------------------
//  PATCH /api/checklist/:itemId — toggle done and/or edit the text.
// ---------------------------------------------------------------------------
const UpdateSchema = z
  .object({
    done: z.boolean(),
    text: z.string().trim().min(1).max(300),
  })
  .partial();

checklistRouter.patch("/checklist/:itemId", async (req, res) => {
  const parsed = UpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid update" });
  }
  try {
    const item = await prisma.checklistItem.update({
      where: { id: req.params.itemId },
      data: parsed.data,
    });
    res.json(toApiShape(item));
  } catch (err) {
    console.error("PATCH checklist item failed:", err);
    res.status(404).json({ error: "Item not found" });
  }
});

// ---------------------------------------------------------------------------
//  DELETE /api/checklist/:itemId
// ---------------------------------------------------------------------------
checklistRouter.delete("/checklist/:itemId", async (req, res) => {
  try {
    await prisma.checklistItem.delete({ where: { id: req.params.itemId } });
    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE checklist item failed:", err);
    res.status(404).json({ error: "Item not found" });
  }
});
