/**
 * ============================================================================
 *  api.ts — one small helper for talking to the backend.
 * ============================================================================
 *
 *  Every page needs to fetch data. Instead of repeating the same fetch/error
 *  code everywhere, we write it ONCE here. This is the DRY principle:
 *  "Don't Repeat Yourself."
 * ============================================================================
 */

// Where the backend lives. In local development this is empty, so requests go
// to "/api/…" and Vite's proxy forwards them. When the app is DEPLOYED, we set
// VITE_API_URL to the backend's public URL (e.g. https://my-backend.onrender.com)
// so the hosted frontend can reach the hosted backend.
export const API_BASE = import.meta.env.VITE_API_URL ?? "";

// The shape of the Student Profile as the API sends it.
// Keeping shared types in one place = no mismatched shapes between pages.
export type StudentProfile = {
  name: string;
  age: number;
  gradeLevel: string;
  learningLevel: "Beginner" | "Intermediate" | "Advanced";
  explanationStyles: string[];
  updatedAt: string;
};

// One validation problem reported by the backend (from Zod).
export type ApiIssue = { field: string; message: string };

// ---------------------------------------------------------------------------
//  Assignment types + shared option lists (must match the backend's lists).
// ---------------------------------------------------------------------------
export type Assignment = {
  id: string;
  title: string;
  subject: string;
  teacher: string;
  type: string;
  dueDate: string | null;
  difficulty: string;
  estimatedMinutes: number | null;
  targetGrade: number | null;
  predictedGrade: number | null;
  actualGrade: number | null;
  instructions: string;
  rubric: string;
  notes: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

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

// Whether the Google connectors are set up / connected.
export type ConnectorStatus = {
  configured: boolean;
  connected: boolean;
  email: string;
};

// One in-app notification (a due-date reminder).
export type AppNotification = {
  id: string;
  title: string;
  message: string;
  kind: string;
  read: boolean;
  assignmentId: string | null;
  createdAt: string;
};

// The aggregated analytics for charts.
export type Analytics = {
  summary: {
    total: number;
    completed: number;
    gradedCount: number;
    averageGrade: number;
    averagePredicted: number;
    totalHours: number;
  };
  grades: { title: string; predicted: number | null; actual: number | null }[];
  timeBySubject: { subject: string; minutes: number }[];
  difficultyBySubject: { subject: string; difficulty: number }[];
  trend: { label: string; added: number; completed: number }[];
};

// The computed writing-style profile.
export type WritingProfile = {
  avgSentenceLength: number;
  avgWordLength: number;
  vocabularyRichness: number;
  readingLevel: number;
  avgParagraphSentences: number;
  tone: string;
  styleSummary: string;
  sampleCount: number;
  wordsAnalyzed: number;
};

// A short preview of one of the student's writing samples.
export type WritingSampleInfo = {
  id: string;
  title: string;
  preview: string;
  wordCount: number;
  createdAt: string;
};

// The Revision Coach's plan to help you reach your target grade.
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

// The result of reviewing a draft against the rubric.
export type DraftReview = {
  source: "engine" | "claude";
  wordCount: number;
  addressed: string[];
  missing: string[];
  suggestions: string[];
  estimatedGrade: number;
  explanation: string;
};

// The full coaching result from the AI Study Coach.
export type Coaching = {
  source: "engine" | "claude";
  explanation: string;
  whatTeacherWants: string;
  tasks: { title: string; minutes: number }[];
  schedule: { day: string; focus: string }[];
  brainstorm: string[];
  outline: string[];
  research: string[];
  practiceQuestions: string[];
};

// One uploaded file attached to an assignment.
export type UploadedFile = {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  extractedText: string;
  hasText: boolean;
  createdAt: string;
};

/**
 * uploadFile — send a real file to the backend as "multipart/form-data".
 * (Our normal apiFetch sends JSON; file uploads need this different format.)
 * We do NOT set the Content-Type header — the browser sets it automatically
 * with the special "boundary" that multipart uploads require.
 */
export async function uploadFile(
  path: string,
  file: File
): Promise<{ file: UploadedFile; note: string }> {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch(API_BASE + path, { method: "POST", body: form });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(data?.error ?? "Upload failed", data?.issues ?? []);
  }
  return data;
}

// One checklist item for an assignment.
export type ChecklistItem = {
  id: string;
  text: string;
  points: number | null;
  done: boolean;
  order: number;
  source: string; // "rubric" | "generated" | "manual"
};

// The structured result the NLP parser returns from raw instructions.
export type ParsedAssignment = {
  title: string;
  subject: string;
  type: string;
  topic: string | null;
  dueDate: string | null;
  dueDateText: string | null;
  deliverables: string[];
  materials: string[];
  gradingCriteria: string[];
  hasRubric: boolean;
  difficulty: string;
  estimatedMinutes: number;
};

// A small emoji for each subject/type, just to make cards friendlier.
export const TYPE_EMOJI: Record<string, string> = {
  Essay: "📝",
  "Lab Report": "🔬",
  Presentation: "📊",
  Project: "🛠️",
  Worksheet: "📄",
  "Quiz/Test": "🧪",
  Reading: "📖",
  Other: "📌",
};

/**
 * A custom Error that carries the backend's validation issues, so forms can
 * show "age: must be at most 25" next to the right field.
 */
export class ApiError extends Error {
  issues: ApiIssue[];
  constructor(message: string, issues: ApiIssue[] = []) {
    super(message);
    this.issues = issues;
  }
}

/**
 * apiFetch = fetch + JSON + friendly errors, in one call.
 *
 * Usage:
 *   const profile = await apiFetch<StudentProfile>("/api/profile");
 *   await apiFetch("/api/profile", { method: "PUT", body: {...} });
 */
export async function apiFetch<T>(
  path: string,
  options?: { method?: string; body?: unknown }
): Promise<T> {
  const response = await fetch(API_BASE + path, {
    method: options?.method ?? "GET",
    headers: { "Content-Type": "application/json" },
    // JSON.stringify turns a JS object into JSON text for sending.
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  // Try to read the response body as JSON either way — error responses
  // from our backend also contain useful JSON (like validation issues).
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.error ?? `Request failed (${response.status})`,
      data?.issues ?? []
    );
  }

  return data as T;
}
