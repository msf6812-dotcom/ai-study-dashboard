/**
 * ============================================================================
 *  revision.service.ts — the "Revision Coach".
 * ============================================================================
 *
 *  You paste your FINISHED draft. The coach tells you EXACTLY what to improve
 *  to reach your target grade — specific issues and how to fix each one — plus
 *  what you already did well and questions to guide your revision.
 *
 *  ⚠️ IMPORTANT GUARDRAIL: it never rewrites your essay or writes any part of
 *  it. It points; YOU revise. That keeps the work 100% yours.
 * ============================================================================
 */

import { getAiProvider } from "../../ai/index.js";
import { engineReview } from "../review/review.service.js";
import { getStyleInstruction } from "../writingProfile/writing.service.js";

export type RevisionPlan = {
  source: "engine" | "claude";
  currentGrade: number;
  targetGrade: number;
  gap: number;
  strengths: string[];
  improvements: { area: string; issue: string; howToFix: string }[];
  guidingQuestions: string[];
  encouragement: string;
};

type AssignmentLike = {
  type: string;
  rubric: string;
  targetGrade: number | null;
};

// Give a concrete "how to fix" tip for a rubric criterion, by its keywords.
function howToFix(criterion: string): string {
  const c = criterion.toLowerCase();
  if (c.includes("thesis"))
    return "Add one clear sentence stating your main argument (usually at the end of your intro).";
  if (c.includes("evidence") || c.includes("quote") || c.includes("example"))
    return "Add a specific quote or example, then explain in your own words how it supports your point.";
  if (c.includes("citation") || c.includes("source"))
    return "Show where each fact or quote comes from (author, page, or link).";
  if (c.includes("grammar") || c.includes("spelling"))
    return "Read your draft out loud, or use a spell-checker, to catch mistakes.";
  if (c.includes("conclusion"))
    return "End by restating your main point in fresh words plus one final thought.";
  if (c.includes("intro"))
    return "Start with a hook (a question or interesting fact), then lead into your main point.";
  if (c.includes("paragraph") || c.includes("structure"))
    return "Give each paragraph ONE clear idea, with a topic sentence at the start.";
  return "Make sure this requirement is clearly and fully addressed in your draft.";
}

const GUIDING: Record<string, string[]> = {
  Essay: [
    "Can a reader find your main point in the first paragraph?",
    "Does every paragraph support that main point?",
    "Did you explain your evidence, not just drop it in?",
  ],
  "Lab Report": [
    "Is your hypothesis clearly stated?",
    "Do your results actually connect to your conclusion?",
  ],
  Reading: [
    "Did you capture the MAIN idea, not just details?",
    "Can you back up your points with the text?",
  ],
};

const GENERIC_GUIDING = [
  "Did you do everything the instructions asked?",
  "Is each part clear to someone reading it for the first time?",
  "What is the single weakest part, and how could you strengthen it?",
];

// ---------------------------------------------------------------------------
//  The rule-based engine.
// ---------------------------------------------------------------------------
export function engineRevision(draft: string, a: AssignmentLike): RevisionPlan {
  // Reuse the Draft-Review engine to see what's covered vs. missing.
  const review = engineReview(draft, a);
  const target = a.targetGrade ?? 90;
  const gap = Math.max(0, target - review.estimatedGrade);

  const improvements = review.missing.map((m) => ({
    area: m,
    issue: "This requirement isn't clearly in your draft yet.",
    howToFix: howToFix(m),
  }));

  // If it's short, add a length improvement near the top.
  if (review.wordCount < 120) {
    improvements.unshift({
      area: "Detail & length",
      issue: "Your draft looks short.",
      howToFix: "Add more explanation and a specific example to each main point.",
    });
  }

  const encouragement =
    gap <= 0
      ? "You're already at your target — a final proofread and you're set! 🎉"
      : gap <= 8
        ? "You're close! Fix the items below and you should reach your goal. 💪"
        : "There's real room to grow here — work through the fixes one at a time. You've got this!";

  return {
    source: "engine",
    currentGrade: review.estimatedGrade,
    targetGrade: target,
    gap,
    strengths:
      review.addressed.length > 0
        ? review.addressed
        : ["You made a start — that's the hardest part!"],
    improvements,
    guidingQuestions: GUIDING[a.type] ?? GENERIC_GUIDING,
    encouragement,
  };
}

// ---------------------------------------------------------------------------
//  The real-Claude path (detailed, specific guidance — still no rewriting).
// ---------------------------------------------------------------------------
function buildPrompt(draft: string, a: AssignmentLike): string {
  return [
    "You are a writing tutor. The student wants to reach a grade of",
    `${a.targetGrade ?? 90}. Give a REVISION PLAN — specific things to improve so`,
    "THEY can revise it themselves. Return ONLY JSON with keys:",
    '"currentGrade" (number 0-100), "strengths" (array of strings),',
    '"improvements" (array of {"area": string, "issue": string, "howToFix": string}),',
    '"guidingQuestions" (array of strings), "encouragement" (string).',
    "",
    `Assignment type: ${a.type}.`,
    a.rubric ? `Rubric: ${a.rubric}` : "No rubric — use good standards for this type.",
    "",
    "DRAFT:",
    draft.slice(0, 6000),
    "",
    "CRITICAL: Do NOT rewrite the draft or write any sentences for them. Only",
    "point out what to improve and HOW, so the work stays entirely the student's.",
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
export async function getRevisionPlan(
  draft: string,
  a: AssignmentLike
): Promise<RevisionPlan> {
  const engine = engineRevision(draft, a);

  const ai = getAiProvider();
  if (ai.name !== "anthropic") return engine;

  try {
    const styleNote = await getStyleInstruction();
    const text = await ai.generate({
      system:
        "You are a kind, specific writing tutor. You NEVER rewrite the student's " +
        "work — you only guide them to improve it themselves. Reply with ONLY valid JSON." +
        (styleNote ? ` ${styleNote}` : ""),
      prompt: buildPrompt(draft, a),
      maxTokens: 1500,
    });
    const raw = extractJson(text);
    const target = a.targetGrade ?? 90;
    const current =
      typeof raw.currentGrade === "number"
        ? Math.max(0, Math.min(100, Math.round(raw.currentGrade)))
        : engine.currentGrade;
    return {
      source: "claude",
      currentGrade: current,
      targetGrade: target,
      gap: Math.max(0, target - current),
      strengths: Array.isArray(raw.strengths)
        ? raw.strengths.map(String)
        : engine.strengths,
      improvements: Array.isArray(raw.improvements)
        ? raw.improvements.map((i: any) => ({
            area: String(i.area ?? "Improvement"),
            issue: String(i.issue ?? ""),
            howToFix: String(i.howToFix ?? i.fix ?? ""),
          }))
        : engine.improvements,
      guidingQuestions: Array.isArray(raw.guidingQuestions)
        ? raw.guidingQuestions.map(String)
        : engine.guidingQuestions,
      encouragement:
        typeof raw.encouragement === "string"
          ? raw.encouragement
          : engine.encouragement,
    };
  } catch (err) {
    console.error("AI revision failed, using engine:", err);
    return engine;
  }
}
