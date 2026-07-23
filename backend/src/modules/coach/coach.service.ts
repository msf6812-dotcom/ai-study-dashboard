/**
 * ============================================================================
 *  coach.service.ts — the AI Study Coach's brain.
 * ============================================================================
 *
 *  Given an assignment (and the student's profile), the coach produces a full
 *  study plan: a simple explanation, a task breakdown with time estimates, a
 *  day-by-day schedule, brainstorming ideas, an outline, research topics, and
 *  practice questions.
 *
 *  TWO WAYS IT WORKS (thanks to our AI Service Layer):
 *    • Real Claude key  → we ask Claude for rich, personalized coaching (JSON).
 *    • Free Mock mode    → a rule-based ENGINE builds coaching from the actual
 *                          assignment details. Tailored, free, and instant.
 *
 *  Both return the exact same shape, so the frontend never has to care which
 *  one produced it.
 * ============================================================================
 */

import { getAiProvider } from "../../ai/index.js";
import { getStyleInstruction } from "../writingProfile/writing.service.js";

// The full coaching result.
export type Coaching = {
  source: "engine" | "claude"; // who produced it
  explanation: string;
  whatTeacherWants: string;
  tasks: { title: string; minutes: number }[];
  schedule: { day: string; focus: string }[];
  brainstorm: string[];
  outline: string[];
  research: string[];
  practiceQuestions: string[];
};

// The bits of an assignment the coach needs.
type AssignmentLike = {
  title: string;
  subject: string;
  type: string;
  instructions: string;
  rubric: string;
  dueDate: Date | null;
  difficulty: string;
  targetGrade: number | null;
  estimatedMinutes: number | null;
};

type ProfileLike = {
  gradeLevel: string;
  learningLevel: string;
  explanationStyles: string[];
};

// ===========================================================================
//  PART 1: the rule-based ENGINE (used in mock mode, or as a safety fallback).
// ===========================================================================

// "How to do it" steps for each assignment type.
const TASK_STEPS: Record<string, string[]> = {
  Essay: [
    "Understand the prompt and pick your main idea (thesis)",
    "Gather evidence and quotes",
    "Write a rough first draft",
    "Revise for clarity and add your citations",
    "Proofread for grammar and spelling",
  ],
  "Lab Report": [
    "Re-read the experiment and write your hypothesis",
    "List your materials and procedure",
    "Record your data and observations",
    "Analyze what the results mean",
    "Write your conclusion",
  ],
  Presentation: [
    "Choose your main points",
    "Build your slides or visuals",
    "Write short speaker notes",
    "Practice out loud and time yourself",
    "Do a final run-through",
  ],
  Project: [
    "Plan and sketch your design",
    "Gather your materials",
    "Build the main part",
    "Test it and fix problems",
    "Prepare your explanation",
  ],
  Worksheet: [
    "Read all the instructions",
    "Do the questions you find easiest first",
    "Work through the harder questions",
    "Show your work where needed",
    "Check all your answers",
  ],
  "Quiz/Test": [
    "Gather your notes and materials",
    "Make flashcards or a study sheet",
    "Practice the hardest topics",
    "Take a practice quiz",
    "Do a quick final review",
  ],
  Reading: [
    "Preview the pages (headings, pictures)",
    "Read carefully and take notes",
    "Summarize the main ideas",
    "Write down any questions",
    "Review your notes",
  ],
  Other: [
    "Make sure you understand the task",
    "Break it into smaller steps",
    "Do the main work",
    "Check it over",
    "Get it ready to submit",
  ],
};

// Type-specific idea banks.
const IDEA_BANKS: Record<
  string,
  { brainstorm: string[]; outline: string[]; research: string[]; questions: string[] }
> = {
  Essay: {
    brainstorm: [
      "What is the ONE main point you want to make?",
      "List 3 reasons or examples that support it",
      "Think of a strong opening sentence to grab attention",
    ],
    outline: [
      "Introduction — hook + your thesis",
      "Body paragraph 1 — first reason + evidence",
      "Body paragraph 2 — second reason + evidence",
      "Body paragraph 3 — third reason + evidence",
      "Conclusion — restate your point + final thought",
    ],
    research: [
      "Find 2–3 reliable sources that back up your thesis",
      "Look for a strong quote you can use",
      "Check facts and dates you plan to mention",
    ],
    questions: [
      "What is my thesis in one sentence?",
      "What evidence best supports each paragraph?",
      "Does my conclusion tie everything together?",
    ],
  },
  "Lab Report": {
    brainstorm: [
      "What question is the experiment trying to answer?",
      "What do you PREDICT will happen, and why?",
      "What could go wrong, and how will you handle it?",
    ],
    outline: [
      "Title & purpose",
      "Hypothesis",
      "Materials & procedure",
      "Data & observations",
      "Analysis & conclusion",
    ],
    research: [
      "Look up the science concept behind the experiment",
      "Find the correct units for your measurements",
      "Check what a 'good' result should look like",
    ],
    questions: [
      "Did the results match my hypothesis?",
      "What might have caused any errors?",
      "What would I change if I did it again?",
    ],
  },
  Reading: {
    brainstorm: [
      "What do you already know about this topic?",
      "What are you curious to find out?",
    ],
    outline: [
      "Main idea of the reading",
      "Key supporting details",
      "New words or ideas you learned",
      "Your questions or reactions",
    ],
    research: [
      "Look up any words you didn't understand",
      "Find background on the author or topic",
    ],
    questions: [
      "What was the main idea?",
      "What are two details that support it?",
      "How does this connect to class?",
    ],
  },
};

// A generic idea bank for types without a specific one.
const GENERIC_IDEAS = {
  brainstorm: [
    "What exactly is being asked of you?",
    "What's the hardest part, and how will you tackle it?",
    "What would an amazing version of this look like?",
  ],
  outline: [
    "Beginning — what you'll start with",
    "Middle — the main work",
    "End — how you'll finish and check it",
  ],
  research: [
    "Find one reliable source about your topic",
    "Look up anything you're unsure about",
  ],
  questions: [
    "Did I do everything the instructions asked?",
    "Is my work clear and neat?",
    "What could make this even better?",
  ],
};

// Pull a topic out of the title (e.g. "Essay on The Outsiders" → "The Outsiders").
function topicFromTitle(title: string, subject: string): string {
  const onMatch = title.match(/\bon\s+(.+)$/i);
  if (onMatch) return onMatch[1].trim();
  return subject !== "General" ? subject : title;
}

// Split the total estimated time across the tasks (rounded to 5 minutes).
function splitMinutes(total: number, count: number): number[] {
  const each = Math.max(5, Math.round(total / count / 5) * 5);
  return new Array(count).fill(each);
}

// How many days until the due date (0 if today/past/none).
function daysUntil(due: Date | null): number {
  if (!due) return 0;
  const ms = due.getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

// Turn a day-offset into a friendly label ("Today", "Tomorrow", or a weekday).
function dayLabel(offset: number): string {
  if (offset === 0) return "Today";
  if (offset === 1) return "Tomorrow";
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString(undefined, { weekday: "long" });
}

export function engineCoaching(
  a: AssignmentLike,
  _profile: ProfileLike
): Coaching {
  const topic = topicFromTitle(a.title, a.subject);
  const steps = TASK_STEPS[a.type] ?? TASK_STEPS.Other;
  const totalMinutes = a.estimatedMinutes ?? 60;
  const mins = splitMinutes(totalMinutes, steps.length);
  const tasks = steps.map((title, i) => ({ title, minutes: mins[i] }));

  // Build a schedule: spread the tasks across the days you have.
  const days = Math.max(1, Math.min(daysUntil(a.dueDate) || 3, tasks.length));
  const perDay = Math.ceil(tasks.length / days);
  const schedule: { day: string; focus: string }[] = [];
  for (let d = 0; d < days; d++) {
    const slice = tasks.slice(d * perDay, d * perDay + perDay);
    if (slice.length === 0) break;
    schedule.push({
      day: dayLabel(d),
      focus: slice.map((t) => t.title).join("; "),
    });
  }

  const ideas = IDEA_BANKS[a.type] ?? GENERIC_IDEAS;

  // Only say "about <topic>" if the topic is different from the subject.
  const topicPhrase =
    topic && topic.toLowerCase() !== a.subject.toLowerCase()
      ? ` about ${topic}`
      : "";

  return {
    source: "engine",
    explanation:
      `This is a ${a.difficulty.toLowerCase()} ${a.type.toLowerCase()} ` +
      `for ${a.subject}${topicPhrase}. In plain words: you need to ` +
      `${a.type === "Essay" ? "write a clear piece with a main point and support" : a.type === "Reading" ? "read carefully and understand the key ideas" : "complete the work step by step and check it before submitting"}. ` +
      `Take it one small step at a time — you've got this! 💪`,
    whatTeacherWants: a.rubric.trim()
      ? "Your teacher gave a rubric, so match each item on it. Open the Checklist tab to tick off every requirement."
      : a.instructions.trim()
        ? "Follow the instructions closely and make sure you include everything they mention."
        : "Do the assignment fully and neatly, and double-check it before you turn it in.",
    tasks,
    schedule,
    brainstorm: ideas.brainstorm,
    outline: ideas.outline,
    research: ideas.research,
    practiceQuestions: ideas.questions,
  };
}

// ===========================================================================
//  PART 2: the real-Claude path (rich, personalized coaching).
// ===========================================================================

function buildPrompt(a: AssignmentLike, profile: ProfileLike): string {
  return [
    "Coach this student on their assignment. Return ONLY a JSON object with these keys:",
    '"explanation" (string, simple words), "whatTeacherWants" (string),',
    '"tasks" (array of {"title": string, "minutes": number}),',
    '"schedule" (array of {"day": string, "focus": string}),',
    '"brainstorm" (array of strings), "outline" (array of strings),',
    '"research" (array of strings), "practiceQuestions" (array of strings).',
    "",
    `Student: ${profile.gradeLevel}, ${profile.learningLevel} level. Prefers: ${profile.explanationStyles.join(", ")}.`,
    "",
    `Assignment: "${a.title}" (${a.type}, ${a.subject}). Difficulty: ${a.difficulty}.`,
    a.targetGrade ? `Target grade: ${a.targetGrade}.` : "",
    a.estimatedMinutes ? `Estimated total time: ${a.estimatedMinutes} minutes.` : "",
    a.dueDate ? `Due: ${a.dueDate.toDateString()}.` : "",
    a.instructions ? `Instructions: ${a.instructions}` : "",
    a.rubric ? `Rubric: ${a.rubric}` : "",
    "",
    "Coach and guide the student — do NOT write the assignment for them.",
  ]
    .filter(Boolean)
    .join("\n");
}

// Try to pull a JSON object out of the AI's text (it may wrap it in ```json).
function extractJson(text: string): unknown {
  const cleaned = text.replace(/```json/gi, "").replace(/```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON found");
  return JSON.parse(cleaned.slice(start, end + 1));
}

// Make sure the AI's JSON has the right shape (fill any gaps from the engine).
function coerceCoaching(raw: any, fallback: Coaching): Coaching {
  const arr = (v: unknown, f: string[]) =>
    Array.isArray(v) ? v.map(String) : f;
  return {
    source: "claude",
    explanation: typeof raw.explanation === "string" ? raw.explanation : fallback.explanation,
    whatTeacherWants:
      typeof raw.whatTeacherWants === "string" ? raw.whatTeacherWants : fallback.whatTeacherWants,
    tasks:
      Array.isArray(raw.tasks) && raw.tasks.length
        ? raw.tasks.map((t: any) => ({
            title: String(t.title ?? t),
            minutes: Number(t.minutes) || 20,
          }))
        : fallback.tasks,
    schedule:
      Array.isArray(raw.schedule) && raw.schedule.length
        ? raw.schedule.map((s: any) => ({
            day: String(s.day ?? ""),
            focus: String(s.focus ?? s),
          }))
        : fallback.schedule,
    brainstorm: arr(raw.brainstorm, fallback.brainstorm),
    outline: arr(raw.outline, fallback.outline),
    research: arr(raw.research, fallback.research),
    practiceQuestions: arr(raw.practiceQuestions, fallback.practiceQuestions),
  };
}

// ===========================================================================
//  The main entry point.
// ===========================================================================
export async function getCoaching(
  a: AssignmentLike,
  profile: ProfileLike
): Promise<Coaching> {
  // Always have the engine result ready as a reliable fallback.
  const engine = engineCoaching(a, profile);

  const ai = getAiProvider();
  // Only bother with the AI path when a real provider is active.
  if (ai.name !== "anthropic") {
    return engine;
  }

  try {
    const styleNote = await getStyleInstruction(); // adapt to the student's writing
    const text = await ai.generate({
      system:
        "You are a warm, encouraging study coach for a 9th grader. Coach and " +
        "guide — never do the work for them. Reply with ONLY valid JSON." +
        (styleNote ? ` ${styleNote}` : ""),
      prompt: buildPrompt(a, profile),
      maxTokens: 1500,
    });
    return coerceCoaching(extractJson(text), engine);
  } catch (err) {
    console.error("AI coaching failed, using engine fallback:", err);
    return engine;
  }
}
