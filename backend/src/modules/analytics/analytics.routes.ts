/**
 * ============================================================================
 *  Analytics module — crunch the assignments into numbers for charts.
 * ============================================================================
 *
 *    GET /api/analytics → summary stats + grouped data ready for charts
 *
 *  This is a small "data pipeline": read all assignments, then GROUP and
 *  SUMMARIZE them (by subject, by week, etc.) into tidy arrays the frontend
 *  can hand straight to a chart library.
 * ============================================================================
 */

import { Router } from "express";
import { prisma } from "../../db.js";

export const analyticsRouter = Router();

// Turn a date into the Monday of its week (as YYYY-MM-DD) for grouping.
function weekStart(d: Date): string {
  const dt = new Date(d);
  const day = (dt.getDay() + 6) % 7; // make Monday = 0
  dt.setDate(dt.getDate() - day);
  dt.setHours(0, 0, 0, 0);
  return dt.toISOString().slice(0, 10);
}

// Average of a list of numbers (0 if empty).
function avg(nums: number[]): number {
  if (nums.length === 0) return 0;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

const DIFFICULTY_SCORE: Record<string, number> = { Easy: 1, Medium: 2, Hard: 3 };

analyticsRouter.get("/", async (_req, res) => {
  try {
    const items = await prisma.assignment.findMany();

    // ---- Summary stat tiles ----
    const completed = items.filter((a) => a.status === "Completed").length;
    const actuals = items
      .map((a) => a.actualGrade)
      .filter((g): g is number => g !== null);
    const predicteds = items
      .map((a) => a.predictedGrade)
      .filter((g): g is number => g !== null);
    const totalMinutes = items.reduce(
      (sum, a) => sum + (a.estimatedMinutes ?? 0),
      0
    );

    const summary = {
      total: items.length,
      completed,
      gradedCount: actuals.length,
      averageGrade: avg(actuals),
      averagePredicted: avg(predicteds),
      totalHours: Math.round((totalMinutes / 60) * 10) / 10,
    };

    // ---- Predicted vs actual grade, per assignment (only those with a grade) ----
    const grades = items
      .filter((a) => a.predictedGrade !== null || a.actualGrade !== null)
      .map((a) => ({
        title: a.title.length > 22 ? a.title.slice(0, 20) + "…" : a.title,
        predicted: a.predictedGrade,
        actual: a.actualGrade,
      }));

    // ---- Estimated time per subject ----
    const timeMap = new Map<string, number>();
    for (const a of items) {
      timeMap.set(a.subject, (timeMap.get(a.subject) ?? 0) + (a.estimatedMinutes ?? 0));
    }
    const timeBySubject = [...timeMap.entries()]
      .map(([subject, minutes]) => ({ subject, minutes }))
      .filter((x) => x.minutes > 0)
      .sort((a, b) => b.minutes - a.minutes);

    // ---- Average difficulty per subject (1=Easy … 3=Hard) ----
    const diffMap = new Map<string, number[]>();
    for (const a of items) {
      const score = DIFFICULTY_SCORE[a.difficulty] ?? 2;
      diffMap.set(a.subject, [...(diffMap.get(a.subject) ?? []), score]);
    }
    const difficultyBySubject = [...diffMap.entries()]
      .map(([subject, scores]) => ({
        subject,
        difficulty: Math.round((scores.reduce((x, y) => x + y, 0) / scores.length) * 10) / 10,
      }))
      .sort((a, b) => b.difficulty - a.difficulty);

    // ---- Weekly trend: how many added vs completed each week ----
    const weekMap = new Map<string, { added: number; completed: number }>();
    for (const a of items) {
      const wAdded = weekStart(a.createdAt);
      const bucketA = weekMap.get(wAdded) ?? { added: 0, completed: 0 };
      bucketA.added += 1;
      weekMap.set(wAdded, bucketA);
      if (a.status === "Completed") {
        const wDone = weekStart(a.updatedAt);
        const bucketD = weekMap.get(wDone) ?? { added: 0, completed: 0 };
        bucketD.completed += 1;
        weekMap.set(wDone, bucketD);
      }
    }
    const trend = [...weekMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([week, v]) => ({
        // Show a friendly "Jul 21" label.
        label: new Date(week + "T00:00:00").toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
        added: v.added,
        completed: v.completed,
      }));

    res.json({ summary, grades, timeBySubject, difficultyBySubject, trend });
  } catch (err) {
    console.error("GET analytics failed:", err);
    res.status(500).json({ error: "Could not load analytics" });
  }
});
