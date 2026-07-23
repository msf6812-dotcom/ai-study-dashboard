/**
 * ============================================================================
 *  DraftReviewTab.tsx — paste a draft, get feedback + a grade estimate.
 * ============================================================================
 *
 *  1. Paste your draft → "Review my draft".
 *  2. See what's covered, what's missing, suggestions, and a predicted grade.
 *  3. A "Review before submission" checklist must be fully ticked before you
 *     can mark the assignment "Ready to Submit".
 * ============================================================================
 */

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, type DraftReview } from "../lib/api";

// The final checks a student should do before submitting.
const PRE_SUBMIT = [
  "I read my whole draft from start to finish",
  "I checked spelling and grammar",
  "I met every item on the rubric / checklist",
  "I saved my work",
];

// Pick a color for the predicted grade.
function gradeColor(g: number): string {
  if (g >= 90) return "text-emerald-600 dark:text-emerald-400";
  if (g >= 75) return "text-indigo-600 dark:text-indigo-400";
  if (g >= 60) return "text-amber-600 dark:text-amber-400";
  return "text-rose-600 dark:text-rose-400";
}

export default function DraftReviewTab({
  assignmentId,
}: {
  assignmentId: string;
}) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [checks, setChecks] = useState<boolean[]>(PRE_SUBMIT.map(() => false));

  const review = useMutation({
    mutationFn: () =>
      apiFetch<DraftReview>(`/api/assignments/${assignmentId}/review`, {
        method: "POST",
        body: { draft },
      }),
    onSuccess: () => {
      // The predicted grade changed on the assignment — refresh it.
      queryClient.invalidateQueries({ queryKey: ["assignment", assignmentId] });
    },
  });

  // Mark the assignment "Ready to Submit".
  const markReady = useMutation({
    mutationFn: () =>
      apiFetch(`/api/assignments/${assignmentId}`, {
        method: "PATCH",
        body: { status: "Ready to Submit" },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["assignment", assignmentId] }),
  });

  const r = review.data;
  const allChecked = checks.every(Boolean);

  return (
    <div className="space-y-4">
      {/* Draft input */}
      <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
        <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Paste your draft
        </label>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Paste what you've written so far…"
          className="mt-2 h-40 w-full resize-y rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="button"
          onClick={() => draft.trim() && review.mutate()}
          disabled={!draft.trim() || review.isPending}
          className="mt-3 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-500 disabled:opacity-50 transition"
        >
          {review.isPending ? "Reviewing…" : "🔎 Review my draft"}
        </button>
        <p className="mt-2 text-xs text-slate-400">
          The coach reviews and guides — it won't rewrite your work for you.
        </p>
      </div>

      {/* Results */}
      {r && (
        <div className="space-y-4">
          {/* Grade + summary */}
          <div className="flex flex-col items-center gap-2 rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10 sm:flex-row sm:items-center sm:gap-6">
            <div className="text-center">
              <div className={`text-5xl font-extrabold ${gradeColor(r.estimatedGrade)}`}>
                {r.estimatedGrade}
              </div>
              <div className="text-xs text-slate-400">predicted grade</div>
            </div>
            <div className="flex-1 text-sm text-slate-600 dark:text-slate-300">
              <span className="mb-1 inline-block rounded-full bg-slate-100 dark:bg-slate-700/60 px-2 py-0.5 text-[11px] text-slate-500 dark:text-slate-300">
                {r.source === "claude" ? "🟢 Reviewed by Claude" : "🧪 Reviewed by the engine"}
                {" · "}
                {r.wordCount} words
              </span>
              <p>{r.explanation}</p>
            </div>
          </div>

          {/* Covered vs missing */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-emerald-50/60 dark:bg-emerald-500/10 p-4 ring-1 ring-emerald-200 dark:ring-emerald-500/20">
              <h3 className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                ✅ Looks covered
              </h3>
              {r.addressed.length ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-emerald-900 dark:text-emerald-200">
                  {r.addressed.map((x, i) => <li key={i}>{x}</li>)}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-emerald-700/70">Nothing yet.</p>
              )}
            </div>
            <div className="rounded-2xl bg-rose-50/60 dark:bg-rose-500/10 p-4 ring-1 ring-rose-200 dark:ring-rose-500/20">
              <h3 className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                ❌ Might be missing
              </h3>
              {r.missing.length ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-rose-900 dark:text-rose-200">
                  {r.missing.map((x, i) => <li key={i}>{x}</li>)}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-rose-700/70">Nothing — nice work!</p>
              )}
            </div>
          </div>

          {/* Suggestions */}
          <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-4 ring-1 ring-slate-900/5 dark:ring-white/10">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              💡 Suggestions
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
              {r.suggestions.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </div>
        </div>
      )}

      {/* Review-before-submission gate */}
      <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          🚦 Review before submission
        </h3>
        <p className="text-xs text-slate-400">
          Tick all of these before marking your assignment ready.
        </p>
        <ul className="mt-3 space-y-2">
          {PRE_SUBMIT.map((item, i) => (
            <li key={i} className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={checks[i]}
                onChange={() =>
                  setChecks((c) => c.map((v, j) => (j === i ? !v : v)))
                }
                className="h-5 w-5 rounded accent-indigo-600"
              />
              <span className="text-slate-700 dark:text-slate-200">{item}</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => markReady.mutate()}
          disabled={!allChecked || markReady.isPending}
          className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          {markReady.isSuccess
            ? "✅ Marked Ready to Submit"
            : "Mark as Ready to Submit"}
        </button>
        {!allChecked && (
          <p className="mt-2 text-xs text-slate-400">
            Check all boxes above to enable this.
          </p>
        )}
      </div>
    </div>
  );
}
