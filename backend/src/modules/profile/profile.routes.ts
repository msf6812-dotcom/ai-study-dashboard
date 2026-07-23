/**
 * ============================================================================
 *  Profile module — API routes for the Student Profile.
 * ============================================================================
 *
 *  This module exposes two endpoints:
 *
 *    GET /api/profile   → read the profile (creates a default one if missing)
 *    PUT /api/profile   → update the profile (validated with Zod first!)
 *
 *  THE FLOW FOR AN UPDATE:
 *    Browser form ──JSON──▶ Zod checks it ──clean data──▶ Prisma saves it
 *                              │
 *                              └─ invalid? ──▶ 400 error with helpful messages
 *
 *  WHY VALIDATE? Never trust incoming data. Even our own frontend could have
 *  a bug (or someone could call the API directly). Zod is the bouncer that
 *  makes sure only sensible data reaches the database.
 * ============================================================================
 */

import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../db.js";

// A Router is a mini Express app for one topic. We attach it in index.ts
// under the "/api/profile" path.
export const profileRouter = Router();

// ---------------------------------------------------------------------------
//  Validation schema (the "rules" for what a profile update may contain).
// ---------------------------------------------------------------------------

// The explanation styles we allow. z.enum = "must be one of these strings".
const ExplanationStyle = z.enum([
  "Simple",
  "Detailed",
  "Visual",
  "Step-by-step",
]);

// Rules for the whole update. .partial() at the end means every field is
// OPTIONAL — the frontend may send only the fields that changed.
const ProfileUpdateSchema = z
  .object({
    // Name: 1–50 characters, extra spaces trimmed off.
    name: z.string().trim().min(1, "Name can't be empty").max(50),

    // Age: a whole number between 5 and 25 (a sensible student range).
    age: z.number().int().min(5).max(25),

    // Grade level: e.g. "9th Grade".
    gradeLevel: z.string().trim().min(1).max(30),

    // Learning level: only these three values make sense.
    learningLevel: z.enum(["Beginner", "Intermediate", "Advanced"]),

    // Explanation styles: an ARRAY of allowed styles, at least one.
    explanationStyles: z.array(ExplanationStyle).min(1),
  })
  .partial();

// ---------------------------------------------------------------------------
//  Helpers
// ---------------------------------------------------------------------------

/**
 * The database stores explanationStyles as one comma-separated string
 * (SQLite has no list type). The API speaks in arrays. These two helpers
 * convert between the two worlds.
 */
function stylesToArray(stored: string): string[] {
  return stored.split(",").filter((s) => s.length > 0);
}
function stylesToString(arr: string[]): string {
  return arr.join(",");
}

/**
 * Fetch the profile row, creating it with defaults if it doesn't exist yet.
 * Prisma's "upsert" = UPdate if found, inSERT if not. With an empty update,
 * it simply means "make sure this row exists, then give it to me".
 */
async function getOrCreateProfile() {
  return prisma.studentProfile.upsert({
    where: { id: "me" },
    update: {},
    create: { id: "me" }, // all other columns use their schema defaults
  });
}

/** Shape the database row into the JSON the frontend expects. */
function toApiShape(row: {
  id: string;
  name: string;
  age: number;
  gradeLevel: string;
  learningLevel: string;
  explanationStyles: string;
  updatedAt: Date;
}) {
  return {
    name: row.name,
    age: row.age,
    gradeLevel: row.gradeLevel,
    learningLevel: row.learningLevel,
    explanationStyles: stylesToArray(row.explanationStyles),
    updatedAt: row.updatedAt.toISOString(),
  };
}

// ---------------------------------------------------------------------------
//  GET /api/profile — read the profile.
// ---------------------------------------------------------------------------
profileRouter.get("/", async (_req, res) => {
  try {
    const profile = await getOrCreateProfile();
    res.json(toApiShape(profile));
  } catch (err) {
    console.error("GET /api/profile failed:", err);
    res.status(500).json({ error: "Could not load profile" });
  }
});

// ---------------------------------------------------------------------------
//  PUT /api/profile — update the profile.
//  (PUT is the standard HTTP verb for "replace/update this resource".)
// ---------------------------------------------------------------------------
profileRouter.put("/", async (req, res) => {
  try {
    // 1) VALIDATE. safeParse never throws — it returns success or a list of
    //    problems we can send back to the user in a friendly way.
    const parsed = ProfileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      // Turn Zod's error list into simple "field: message" pairs.
      const issues = parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      return res.status(400).json({ error: "Invalid profile data", issues });
    }

    // 2) Make sure the row exists before updating it.
    await getOrCreateProfile();

    // 3) Build the database update. Only include fields that were sent.
    const data = parsed.data;
    const updated = await prisma.studentProfile.update({
      where: { id: "me" },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.age !== undefined && { age: data.age }),
        ...(data.gradeLevel !== undefined && { gradeLevel: data.gradeLevel }),
        ...(data.learningLevel !== undefined && {
          learningLevel: data.learningLevel,
        }),
        ...(data.explanationStyles !== undefined && {
          explanationStyles: stylesToString(data.explanationStyles),
        }),
      },
    });

    // 4) Send back the fresh profile so the frontend can show it immediately.
    res.json(toApiShape(updated));
  } catch (err) {
    console.error("PUT /api/profile failed:", err);
    res.status(500).json({ error: "Could not save profile" });
  }
});
