/**
 * ============================================================================
 *  review.service.ts — check a student's draft against the rubric.
 * ============================================================================
 *
 *  The student pastes their draft. We compare it to the rubric criteria and:
 *    • see which requirements seem covered vs. missing
 *    • suggest improvements
 *    • estimate a possible grade + explain why
 *
 *  Like the Coach, it runs a free rule-based ENGINE in mock mode, and asks
 *  real Claude for a smarter review when a key is present. Same shape either way.
 *
 *  IMPORTANT: it REVIEWS and COACHES — it never rewrites the work for the student.
 * ============================================================================
 */

import { getAiProvider } from "../../ai/index.js";
import { buildChecklist } from "../rubric/rubric.service.js";
import { getStyleInstruction } from "../writingProfile/writing.service.js";

export type DraftReview = {
  source: "engine" | "claude";
  wordCount: number;
  addressed: string[]; // rubric items the draft seems to cover
  missing: string[]; // rubric items not found
  suggestions: string[];
  estimatedGrade: number; // 0–100
  explanation: string;
};

type AssignmentLike = {
  type: string;
  rubric: string;
  targetGrade: number | null;
};

// Roughly how many words each type usually needs (for a "length" check).
const EXPECTED_WORDS: Record<string, number> = {
  Essay: 500,
  "Lab Report": 400,
  Presentation: 200,
  Project: 300,
  Worksheet: 150,
  "Quiz/Test": 100,
  Reading: 150,
  Other: 250,
};

// Words to ignore when pulling keywords out of a rubric criterion.
const STOP = new Set([
  "with", "your", "that", "this", "from", "have", "must", "should",
  "include", "clear", "make", "sure", "each", "using", "used", "page",
  "least", "about", "them", "then", "into", "also",
]);

function keywords(text: string): string[] {
  const found = text.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  return found.filter((w) => !STOP.has(w));
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

// ---------------------------------------------------------------------------
//  The rule-based engine.
// ---------------------------------------------------------------------------
export function engineReview(
  draft: string,
  a: AssignmentLike
): DraftReview {
  const draftLower = draft.toLowerCase();
  const words = draft.trim().split(/\s+/).filter(Boolean).length;

  // Get the list of criteria (from the rubric, or a generated checklist).
  const { items } = buildChecklist({
    rubric: a.rubric,
    type: a.type,
    targetGrade: a.targetGrade,
  });
  const criteria = items.map((i) => i.text);

  // For each criterion, guess if the draft addresses it by keyword matching.
  const addressed: string[] = [];
  const missing: string[] = [];
  for (const c of criteria) {
    const kws = keywords(c);
    const hit = kws.length > 0 && kws.some((k) => draftLower.includes(k));
    if (hit) addressed.push(c);
    else missing.push(c);
  }

  // Coverage = fraction of criteria the draft seems to cover.
  const coverage = criteria.length ? addressed.length / criteria.length : words > 60 ? 0.7 : 0.3;

  // Length adequacy = how close the draft is to the expected length.
  const expected = EXPECTED_WORDS[a.type] ?? 250;
  const lengthAdequacy = Math.min(1, words / expected);

  // Blend into a grade (kept in a friendly 40–98 range).
  let grade = Math.round(50 + coverage * 35 + lengthAdequacy * 13);
  grade = clamp(grade, 40, 98);

  // Build suggestions.
  const suggestions: string[] = [];
  for (const m of missing.slice(0, 5)) {
    suggestions.push(`Add or strengthen: ${m}`);
  }
  if (words < expected * 0.6) {
    suggestions.push("Your draft looks short — add more detail and examples.");
  }
  suggestions.push("Read it out loud to catch grammar and spelling mistakes.");

  const explanation =
    `Your draft is ${words} words and seems to cover ${addressed.length} of ` +
    `${criteria.length} requirements. ` +
    (lengthAdequacy < 0.6
      ? "It may be a bit short for this kind of assignment. "
      : "The length looks reasonable. ") +
    "This is an automatic estimate — focus on the missing items to raise it. " +
    "(Add a Claude API key for a much smarter, personalized review.)";

  return {
    source: "engine",
    wordCount: words,
    addressed,
    missing,
    suggestions,
    estimatedGrade: grade,
    explanation,
  };
}

// ---------------------------------------------------------------------------
//  The real-Claude path.
// ---------------------------------------------------------------------------
function buildPrompt(draft: string, a: AssignmentLike): string {
  return [
    "Review this student's DRAFT against the rubric. Return ONLY JSON with keys:",
    '"addressed" (array of strings), "missing" (array of strings),',
    '"suggestions" (array of strings), "estimatedGrade" (number 0-100),',
    '"explanation" (string).',
    "",
    `Assignment type: ${a.type}.`,
    a.rubric ? `Rubric: ${a.rubric}` : "No rubric provided — use good standards for this type.",
    "",
    "DRAFT:",
    draft.slice(0, 6000),
    "",
    "Give honest, kind, specific feedback. Do NOT rewrite the draft for them.",
  ].join("\n");
}

function extractJson(text: string): any {
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON found");
  return JSON.parse(cleaned.slice(start, end + 1));
}

// ---------------------------------------------------------------------------
//  Main entry point.
// ---------------------------------------------------------------------------
export async function getReview(
  draft: string,
  a: AssignmentLike
): Promise<DraftReview> {
  const engine = engineReview(draft, a);

  const ai = getAiProvider();
  if (ai.name !== "anthropic") return engine;

  try {
    const styleNote = await getStyleInstruction();
    const text = await ai.generate({
      system:
        "You are a supportive teacher reviewing a 9th grader's draft. Be honest " +
        "but encouraging. Never rewrite their work. Reply with ONLY valid JSON." +
        (styleNote ? ` ${styleNote}` : ""),
      prompt: buildPrompt(draft, a),
      maxTokens: 1200,
    });
    const raw = extractJson(text);
    const arr = (v: unknown, f: string[]) => (Array.isArray(v) ? v.map(String) : f);
    return {
      source: "claude",
      wordCount: engine.wordCount,
      addressed: arr(raw.addressed, engine.addressed),
      missing: arr(raw.missing, engine.missing),
      suggestions: arr(raw.suggestions, engine.suggestions),
      estimatedGrade:
        typeof raw.estimatedGrade === "number"
          ? clamp(Math.round(raw.estimatedGrade), 0, 100)
          : engine.estimatedGrade,
      explanation:
        typeof raw.explanation === "string" ? raw.explanation : engine.explanation,
    };
  } catch (err) {
    console.error("AI review failed, using engine:", err);
    return engine;
  }
}
