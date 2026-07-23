/**
 * ============================================================================
 *  AssignmentWorkspacePage.tsx — one assignment's own "workspace" (Phase 5).
 * ============================================================================
 *
 *  When you click a card on the dashboard, you land here. It has a header with
 *  the key facts and a row of TABS. Each tab is a focused view:
 *
 *    Overview  → all the details
 *    Checklist → the interactive to-do list (Phase 5)
 *    Rubric    → the grading criteria text
 *
 *  Future phases will add more tabs (Coach, Draft Review, Grade Planner…) right
 *  here — the structure is already set up for them.
 * ============================================================================
 */

import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiFetch, TYPE_EMOJI, type Assignment } from "../lib/api";
import { formatDueDate, formatMinutes } from "../lib/dates";
import ChecklistTab from "../components/ChecklistTab";
import FilesTab from "../components/FilesTab";
import CoachTab from "../components/CoachTab";
import DraftReviewTab from "../components/DraftReviewTab";
import GradePlannerTab from "../components/GradePlannerTab";
import RevisionCoachTab from "../components/RevisionCoachTab";

// The tabs we support so far.
const TABS = [
  "Overview",
  "Coach",
  "Checklist",
  "Draft Review",
  "Revision",
  "Grade Planner",
  "Rubric",
  "Files",
] as const;
type Tab = (typeof TABS)[number];

export default function AssignmentWorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("Overview");

  // Load the assignment.
  const { data: a, isLoading, isError } = useQuery({
    queryKey: ["assignment", id],
    queryFn: () => apiFetch<Assignment>(`/api/assignments/${id}`),
    enabled: Boolean(id),
  });

  if (isLoading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white/60 dark:bg-slate-800/50" />;
  }
  if (isError || !a) {
    return (
      <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 p-6 text-rose-700 dark:text-rose-300">
        <p className="font-semibold">Assignment not found.</p>
        <button
          onClick={() => navigate("/")}
          className="mt-3 text-sm underline"
        >
          ← Back to dashboard
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Back link */}
      <button
        onClick={() => navigate("/")}
        className="text-sm text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
      >
        ← Back to dashboard
      </button>

      {/* Header */}
      <div className="mt-3 rounded-2xl bg-white/80 dark:bg-slate-800/60 backdrop-blur shadow ring-1 ring-slate-900/5 dark:ring-white/10 p-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
          {TYPE_EMOJI[a.type] ?? "📌"} {a.subject}
        </span>
        <h1 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
          {a.title}
        </h1>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          {a.teacher && <span>👩‍🏫 {a.teacher}</span>}
          <span>🗓️ {formatDueDate(a.dueDate)}</span>
          <span>📊 {a.status}</span>
        </div>
      </div>

      {/* Tab bar */}
      <div className="mt-5 flex gap-1 overflow-x-auto border-b border-slate-900/5 dark:border-white/10">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`whitespace-nowrap rounded-t-lg px-4 py-2 text-sm font-medium transition ${
              tab === t
                ? "border-b-2 border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="mt-5">
        {tab === "Overview" && <OverviewTab a={a} />}
        {tab === "Coach" && <CoachTab assignmentId={a.id} />}
        {tab === "Checklist" && <ChecklistTab assignmentId={a.id} />}
        {tab === "Draft Review" && <DraftReviewTab assignmentId={a.id} />}
        {tab === "Revision" && <RevisionCoachTab assignmentId={a.id} />}
        {tab === "Grade Planner" && <GradePlannerTab assignmentId={a.id} />}
        {tab === "Rubric" && <RubricTab a={a} />}
        {tab === "Files" && <FilesTab assignmentId={a.id} />}
      </div>
    </div>
  );
}

// ---- Overview tab: all the details at a glance ----
function OverviewTab({ a }: { a: Assignment }) {
  const facts: [string, string][] = [
    ["Type", a.type],
    ["Difficulty", a.difficulty],
    ["Estimated time", formatMinutes(a.estimatedMinutes) ?? "—"],
    ["Target grade", a.targetGrade !== null ? String(a.targetGrade) : "—"],
    ["Predicted grade", a.predictedGrade !== null ? String(a.predictedGrade) : "—"],
    ["Actual grade", a.actualGrade !== null ? String(a.actualGrade) : "—"],
  ];
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {facts.map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl bg-white/80 dark:bg-slate-800/60 px-3 py-2 ring-1 ring-slate-900/5 dark:ring-white/10"
          >
            <div className="text-[11px] uppercase tracking-wide text-slate-400">
              {label}
            </div>
            <div className="text-sm font-medium text-slate-800 dark:text-slate-100">
              {value}
            </div>
          </div>
        ))}
      </div>

      <TextBlock title="📄 Instructions" text={a.instructions} />
      <TextBlock title="📝 Notes" text={a.notes} />
    </div>
  );
}

// ---- Rubric tab ----
function RubricTab({ a }: { a: Assignment }) {
  if (!a.rubric.trim()) {
    return (
      <div className="rounded-2xl bg-amber-50 dark:bg-amber-500/10 p-5 text-sm text-amber-800 dark:text-amber-300">
        No rubric was provided. The Checklist tab generated a smart checklist
        based on the assignment type instead.
      </div>
    );
  }
  return <TextBlock title="📊 Rubric" text={a.rubric} />;
}

// A reusable block for showing a long text field.
function TextBlock({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        {title}
      </h3>
      {text.trim() ? (
        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
          {text}
        </p>
      ) : (
        <p className="mt-2 text-sm italic text-slate-400">Nothing here yet.</p>
      )}
    </div>
  );
}
