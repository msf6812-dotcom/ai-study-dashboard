/**
 * ============================================================================
 *  parser.service.ts — the NLP (Natural Language Processing) engine.
 * ============================================================================
 *
 *  WHAT IS NLP? It means getting a computer to understand human language.
 *  Teacher instructions are written for humans ("Write a 5-paragraph essay,
 *  due Friday, worth 50 points"). This engine reads that messy text and pulls
 *  out the important pieces into a clean, structured shape our app can use.
 *
 *  HOW does it work here? With RULES:
 *    • keyword matching → figure out the assignment TYPE
 *    • pattern matching (regex) → find DATES, points, lists
 *    • simple heuristics → estimate DIFFICULTY and TIME
 *
 *  This is 100% free and offline — no AI needed. It runs instantly.
 * ============================================================================
 */

// The clean, structured result the parser produces.
export type ParsedAssignment = {
  title: string;
  subject: string;
  type: string;
  topic: string | null;
  dueDate: string | null; // ISO date, e.g. "2026-03-06"
  dueDateText: string | null; // the exact words we matched, e.g. "Friday March 6"
  deliverables: string[];
  materials: string[];
  gradingCriteria: string[];
  hasRubric: boolean;
  difficulty: "Easy" | "Medium" | "Hard";
  estimatedMinutes: number;
};

// ---------------------------------------------------------------------------
//  Small lookup tables the rules use.
// ---------------------------------------------------------------------------

// Each assignment type has "signal words". The type with the most signals wins.
const TYPE_KEYWORDS: Record<string, string[]> = {
  Essay: ["essay", "paragraph", "thesis", "composition", "write about", "paper"],
  "Lab Report": ["lab", "experiment", "hypothesis", "procedure", "observation"],
  Presentation: ["present", "slides", "powerpoint", "speech", "oral", "poster"],
  Project: ["project", "build", "design", "model", "create a"],
  Worksheet: ["worksheet", "problems", "exercises", "handout", "questions"],
  "Quiz/Test": ["quiz", "test", "exam", "study for"],
  Reading: ["read", "chapter", "pages", "novel", "textbook"],
};

// Detect a subject from signal words. Falls back to "General".
const SUBJECT_KEYWORDS: Record<string, string[]> = {
  Math: ["math", "algebra", "geometry", "equation", "calculus", "fraction"],
  Science: ["science", "biology", "chemistry", "physics", "lab", "cell", "atom"],
  English: ["essay", "novel", "grammar", "thesis", "literature", "poem"],
  History: ["history", "war", "civilization", "revolution", "ancient", "timeline"],
  "Computer Science": ["code", "program", "python", "algorithm", "software"],
};

// Rough base minutes for each type (before difficulty adjustment).
const BASE_MINUTES: Record<string, number> = {
  Essay: 120,
  "Lab Report": 90,
  Presentation: 150,
  Project: 240,
  Worksheet: 45,
  "Quiz/Test": 60,
  Reading: 45,
  Other: 60,
};

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];
const WEEKDAYS = [
  "sunday", "monday", "tuesday", "wednesday",
  "thursday", "friday", "saturday",
];

// ---------------------------------------------------------------------------
//  Rule 1: detect the assignment TYPE by counting signal words.
// ---------------------------------------------------------------------------
function detectType(text: string): string {
  const lower = text.toLowerCase();
  let bestType = "Other";
  let bestScore = 0;

  for (const [type, words] of Object.entries(TYPE_KEYWORDS)) {
    // Count how many of this type's signal words appear.
    const score = words.reduce(
      (count, word) => (lower.includes(word) ? count + 1 : count),
      0
    );
    if (score > bestScore) {
      bestScore = score;
      bestType = type;
    }
  }
  return bestType;
}

// ---------------------------------------------------------------------------
//  Rule 2: detect the SUBJECT (same idea as type).
// ---------------------------------------------------------------------------
function detectSubject(text: string): string {
  const lower = text.toLowerCase();
  let best = "General";
  let bestScore = 0;
  for (const [subject, words] of Object.entries(SUBJECT_KEYWORDS)) {
    const score = words.reduce((c, w) => (lower.includes(w) ? c + 1 : c), 0);
    if (score > bestScore) {
      bestScore = score;
      best = subject;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
//  Rule 3: find a DUE DATE using several pattern matchers (regex).
//  Returns both an ISO date and the raw text we matched, or nulls.
// ---------------------------------------------------------------------------
function extractDueDate(text: string): { iso: string | null; raw: string | null } {
  const lower = text.toLowerCase();

  // Helper: build an ISO date string (YYYY-MM-DD) from parts.
  const toIso = (y: number, m: number, d: number) =>
    `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

  // If a date has no year, use this year — but if that date already passed,
  // assume the teacher means next year (e.g. "March 3" when it's July).
  const now = new Date();
  const guessYear = (month: number, day: number) => {
    const thisYear = now.getFullYear();
    const candidate = new Date(thisYear, month - 1, day);
    return candidate < now ? thisYear + 1 : thisYear;
  };

  // Pattern A: month name + day, e.g. "March 6", "Mar 6th, 2026".
  const monthName = new RegExp(
    `\\b(${MONTHS.map((m) => m.slice(0, 3)).join("|")})[a-z]*\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(\\d{4}))?`,
    "i"
  );
  const mMatch = lower.match(monthName);
  if (mMatch) {
    const month =
      MONTHS.findIndex((m) => m.startsWith(mMatch[1].toLowerCase())) + 1;
    const day = Number(mMatch[2]);
    const year = mMatch[3] ? Number(mMatch[3]) : guessYear(month, day);
    if (month > 0 && day >= 1 && day <= 31) {
      return { iso: toIso(year, month, day), raw: mMatch[0] };
    }
  }

  // Pattern B: ISO date, e.g. "2026-03-06".
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) {
    return { iso: `${iso[1]}-${iso[2]}-${iso[3]}`, raw: iso[0] };
  }

  // Pattern C: numeric date, e.g. "3/6", "03/06/2026".
  const numeric = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (numeric) {
    const month = Number(numeric[1]);
    const day = Number(numeric[2]);
    let year = numeric[3] ? Number(numeric[3]) : guessYear(month, day);
    if (year < 100) year += 2000; // "26" → 2026
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return { iso: toIso(year, month, day), raw: numeric[0] };
    }
  }

  // Pattern D: relative words like "tomorrow" or "in 3 days".
  if (/\btomorrow\b/.test(lower)) {
    const t = new Date(now);
    t.setDate(t.getDate() + 1);
    return { iso: toIso(t.getFullYear(), t.getMonth() + 1, t.getDate()), raw: "tomorrow" };
  }
  const inDays = lower.match(/\bin (\d{1,2}) days?\b/);
  if (inDays) {
    const t = new Date(now);
    t.setDate(t.getDate() + Number(inDays[1]));
    return { iso: toIso(t.getFullYear(), t.getMonth() + 1, t.getDate()), raw: inDays[0] };
  }

  // Pattern E: a weekday, e.g. "due Friday", "by next Monday" → next such day.
  const weekday = lower.match(
    new RegExp(`\\b(?:by|due|on|next|this)\\s+(${WEEKDAYS.join("|")})\\b`)
  );
  if (weekday) {
    const target = WEEKDAYS.indexOf(weekday[1]);
    const t = new Date(now);
    // Walk forward until we hit that weekday (at least 1 day ahead).
    do {
      t.setDate(t.getDate() + 1);
    } while (t.getDay() !== target);
    return {
      iso: toIso(t.getFullYear(), t.getMonth() + 1, t.getDate()),
      raw: weekday[0],
    };
  }

  return { iso: null, raw: null };
}

// ---------------------------------------------------------------------------
//  Rule 4: pull out list-like items (deliverables, materials, criteria).
//  Splits text into lines and sentences, then keeps ones matching keywords.
// ---------------------------------------------------------------------------
function splitPieces(text: string): string[] {
  // Break into bullet lines AND sentences so we catch both styles of writing.
  const byLine = text
    .split(/\n+/) // first, split on line breaks
    .flatMap((line) => line.split(/\s*•\s*|(?:^|\s)[-*]\s/)) // then split bullets
    .map((s) => s.replace(/^\s*\d+[.)]\s*/, "")) // strip a leading "1." / "2)" list number
    .map((s) => s.trim())
    .filter(Boolean);
  const bySentence = text
    .split(/(?<=[.!?])\s+/g) // split into sentences
    .map((s) => s.trim())
    .filter(Boolean);
  // Combine and de-duplicate.
  return Array.from(new Set([...byLine, ...bySentence]));
}

function findMatching(pieces: string[], keywords: string[], max = 6): string[] {
  const results: string[] = [];
  for (const piece of pieces) {
    const lower = piece.toLowerCase();
    if (keywords.some((k) => lower.includes(k)) && piece.length < 160) {
      results.push(piece.replace(/\s+/g, " ").trim());
    }
    if (results.length >= max) break;
  }
  return results;
}

// ---------------------------------------------------------------------------
//  Rule 5: estimate DIFFICULTY from type, length, and "hard" signal words.
// ---------------------------------------------------------------------------
function estimateDifficulty(
  text: string,
  type: string,
  deliverableCount: number
): "Easy" | "Medium" | "Hard" {
  const lower = text.toLowerCase();
  let score = 0;

  // Harder assignment types add points.
  if (["Project", "Lab Report", "Essay"].includes(type)) score += 2;
  if (type === "Presentation") score += 1;

  // "Hard" signal words.
  const hardWords = ["research", "cite", "sources", "analyze", "evaluate", "defend"];
  score += hardWords.filter((w) => lower.includes(w)).length;

  // Lots of instructions or deliverables = harder.
  if (text.length > 500) score += 1;
  if (deliverableCount >= 4) score += 1;

  if (score >= 4) return "Hard";
  if (score >= 2) return "Medium";
  return "Easy";
}

// ---------------------------------------------------------------------------
//  Rule 6: estimate TIME from base minutes × difficulty × deliverables.
// ---------------------------------------------------------------------------
function estimateMinutes(
  type: string,
  difficulty: "Easy" | "Medium" | "Hard",
  deliverableCount: number
): number {
  const base = BASE_MINUTES[type] ?? 60;
  const multiplier = difficulty === "Hard" ? 1.4 : difficulty === "Easy" ? 0.7 : 1;
  const extra = deliverableCount * 10; // 10 min per extra deliverable
  // Round to the nearest 15 minutes for a tidy number.
  const raw = base * multiplier + extra;
  return Math.max(15, Math.round(raw / 15) * 15);
}

// ---------------------------------------------------------------------------
//  Rule 7: guess a short TITLE and TOPIC.
// ---------------------------------------------------------------------------
function extractTitleAndTopic(text: string, type: string) {
  // Attempt 1: a proper-noun topic after "on"/"about" (keeps "The Outsiders").
  let topicMatch = text.match(/\b(?:on|about)\s+(?:the\s+)?([A-Z][^.,\n]{2,50})/);
  // Attempt 2: any word after "on"/"about" (catches lowercase like "volcanoes").
  if (!topicMatch) {
    topicMatch = text.match(
      /\b(?:on|about)\s+(?:the\s+|a\s+|your\s+)?([A-Za-z][^.,\n]{2,40})/i
    );
  }
  let topic = topicMatch ? topicMatch[1].trim() : null;
  if (topic) {
    // Cut the topic off before common "next-part" words (so "The Outsiders due
    // March 6" becomes just "The Outsiders").
    topic = topic
      .split(/\s+\b(?:due|by|worth|for|before|is|it|and|which|that|on)\b/i)[0]
      .trim();
    // Keep it short and tidy — just the first few words.
    topic = topic.split(/\s+/).slice(0, 5).join(" ").trim();
  }

  // Title: prefer "{type} on {topic}"; else the FIRST SENTENCE (not the whole
  // run-on paragraph); else a generic name.
  const firstSentence = text.split(/(?<=[.!?])\s+/)[0]?.trim() ?? "";
  let title = topic
    ? `${type} on ${topic}`
    : firstSentence.slice(0, 80) || `New ${type}`;
  title = title.replace(/\s+/g, " ").trim();
  return { title, topic };
}

// ---------------------------------------------------------------------------
//  THE MAIN FUNCTION: run every rule and assemble the structured result.
// ---------------------------------------------------------------------------
export function parseAssignment(text: string): ParsedAssignment {
  const pieces = splitPieces(text);

  const type = detectType(text);
  const subject = detectSubject(text);
  const { iso: dueDate, raw: dueDateText } = extractDueDate(text);

  const deliverables = findMatching(pieces, [
    "submit", "turn in", "hand in", "include", "must have",
    "should contain", "at least", "write", "create", "answer",
  ]);
  const materials = findMatching(
    pieces,
    ["you will need", "materials", "bring", "required", "supplies"],
    4
  );
  const gradingCriteria = findMatching(pieces, [
    "point", "points", "%", "percent", "worth", "graded", "rubric", "criteria",
  ]);

  const hasRubric = /\brubric\b/i.test(text) || gradingCriteria.length >= 2;

  const difficulty = estimateDifficulty(text, type, deliverables.length);
  const estimatedMinutes = estimateMinutes(type, difficulty, deliverables.length);
  const { title, topic } = extractTitleAndTopic(text, type);

  return {
    title,
    subject,
    type,
    topic,
    dueDate,
    dueDateText,
    deliverables,
    materials,
    gradingCriteria,
    hasRubric,
    difficulty,
    estimatedMinutes,
  };
}
