/**
 * ============================================================================
 *  rubric.service.ts — turn a rubric into a checklist, or generate one.
 * ============================================================================
 *
 *  Two jobs:
 *    1. parseRubricCriteria(text) → read a rubric and pull out each criterion
 *       (and its point value, if any).
 *    2. generateChecklist(type, targetGrade) → if there's no rubric, build a
 *       sensible checklist based on the assignment TYPE and the grade you want.
 *
 *  Like the NLP parser, this is rule-based: no AI needed, free and instant.
 * ============================================================================
 */

// One checklist item as produced by this engine.
export type ChecklistDraft = {
  text: string;
  points: number | null;
  source: "rubric" | "generated";
};

// ---------------------------------------------------------------------------
//  1) Parse a rubric into criteria.
// ---------------------------------------------------------------------------
export function parseRubricCriteria(rubricText: string): ChecklistDraft[] {
  if (!rubricText || !rubricText.trim()) return [];

  // Split the rubric into candidate lines. Rubrics are usually written one
  // criterion per line or separated by commas/semicolons.
  const rawLines = rubricText
    .split(/\n|;|(?:,(?=\s*[A-Za-z]))/g) // newlines, semicolons, or commas-before-words
    .map((l) => l.replace(/^\s*[-*•]\s*/, "").trim()) // strip bullet markers
    .map((l) => l.replace(/^\s*\d+[.)]\s*/, "").trim()) // strip "1." list numbers
    .filter(Boolean);

  const items: ChecklistDraft[] = [];

  for (const line of rawLines) {
    // Skip an intro label like "Grading rubric:" on its own.
    if (/^(grading|rubric|criteria)\s*:?$/i.test(line)) continue;

    // Find a point value: "(10 pts)", "20 points", "15%", ": 30".
    const pointMatch = line.match(/(\d+)\s*(?:pts?|points?|%)?\b/);
    const points = pointMatch ? Number(pointMatch[1]) : null;

    // Clean the label: remove the point part and leftover punctuation.
    let text = line
      .replace(/\(?\s*\d+\s*(?:pts?|points?|%)\s*\)?/gi, "") // "(10 pts)"
      .replace(/[:\-–—]\s*\d+\s*$/g, "") // trailing ": 30"
      .replace(/[()]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    // Capitalize the first letter for a tidy checklist item.
    if (text.length > 1) text = text[0].toUpperCase() + text.slice(1);

    // Only keep it if there's a real label left (not just a number).
    if (text.length >= 3) {
      items.push({ text, points, source: "rubric" });
    }

    if (items.length >= 15) break; // safety cap
  }

  return items;
}

// ---------------------------------------------------------------------------
//  2) Generate a checklist when there's no rubric.
//     Templates per assignment type, tuned a little by the target grade.
// ---------------------------------------------------------------------------
const TEMPLATES: Record<string, string[]> = {
  Essay: [
    "Write an introduction with a clear thesis",
    "Include at least 3 body paragraphs with evidence",
    "Add a strong conclusion",
    "Check grammar and spelling",
    "Add proper citations / works cited",
    "Meet the required length",
  ],
  "Lab Report": [
    "State a clear hypothesis",
    "List the materials used",
    "Write the step-by-step procedure",
    "Record your observations and data",
    "Analyze what the results mean",
    "Write a conclusion that ties back to the hypothesis",
  ],
  Presentation: [
    "Plan a clear opening",
    "Organize your main points",
    "Create visual aids / slides",
    "Practice out loud for timing",
    "Prepare a strong closing",
    "Practice speaking clearly and making eye contact",
  ],
  Project: [
    "Plan and sketch your design",
    "Gather all materials",
    "Build the main part of the project",
    "Test it and fix any problems",
    "Write a short explanation or label",
    "Get it presentation-ready",
  ],
  Worksheet: [
    "Read all the instructions carefully",
    "Answer every question",
    "Show your work where needed",
    "Double-check your answers",
    "Make sure it's neat and complete",
  ],
  "Quiz/Test": [
    "Review your class notes",
    "Make flashcards or practice questions",
    "Focus extra time on your weak spots",
    "Do a practice run / self-quiz",
    "Get good sleep before the test",
  ],
  Reading: [
    "Read the assigned pages",
    "Take notes or annotate as you read",
    "Summarize the main ideas",
    "Write down any questions you have",
    "Connect it to what you learned in class",
  ],
  Other: [
    "Make sure you understand the task",
    "Break the work into smaller steps",
    "Do the work step by step",
    "Review everything before submitting",
  ],
};

export function generateChecklist(
  type: string,
  targetGrade: number | null
): ChecklistDraft[] {
  const base = TEMPLATES[type] ?? TEMPLATES.Other;
  const items: ChecklistDraft[] = base.map((text) => ({
    text,
    points: null,
    source: "generated",
  }));

  // Aiming high? Add a "go the extra mile" stretch item.
  if (targetGrade !== null && targetGrade >= 90) {
    items.push({
      text: "Extra polish: proofread twice and add detail to exceed expectations",
      points: null,
      source: "generated",
    });
  }

  return items;
}

// ---------------------------------------------------------------------------
//  3) The decision-maker: use the rubric if we can, otherwise generate.
// ---------------------------------------------------------------------------
export function buildChecklist(input: {
  rubric: string;
  type: string;
  targetGrade: number | null;
}): { items: ChecklistDraft[]; usedRubric: boolean } {
  const fromRubric = parseRubricCriteria(input.rubric);
  if (fromRubric.length >= 1) {
    return { items: fromRubric, usedRubric: true };
  }
  return {
    items: generateChecklist(input.type, input.targetGrade),
    usedRubric: false,
  };
}
