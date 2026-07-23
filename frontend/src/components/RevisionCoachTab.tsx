/**
 * ============================================================================
 *  RevisionCoachTab.tsx — the "Revision Coach" (reach your target grade).
 * ============================================================================
 *
 *  Paste your FINISHED draft. The coach shows exactly what to improve to hit
 *  your target grade — you do the revising, so the work stays 100% yours.
 * ============================================================================
 */

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, type RevisionPlan } from "../lib/api";

export default function RevisionCoachTab({
  assignmentId,
}: {
  assignmentId: string;
}) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");

  const plan = useMutation({
    mutationFn: () =>
      apiFetch<RevisionPlan>(`/api/assignments/${assignmentId}/revision`, {
        method: "POST",
        body: { draft },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["assignment", assignmentId] }),
  });

  const p = plan.data;
  const percent = p
    ? Math.min(100, Math.round((p.currentGrade / p.targetGrade) * 100))
    : 0;

  return (
    <div className="space-y-4">
      {/* Honest framing */}
      <div className="rounded-2xl bg-indigo-50/70 dark:bg-indigo-500/10 p-4 text-sm text-indigo-900 dark:text-indigo-200 ring-1 ring-indigo-200 dark:ring-indigo-500/20">
        Paste your <strong>finished draft</strong> and I'll show you exactly what to
        improve to reach your target grade. ✍️ I <strong>won't rewrite it for you</strong>
        {" "}— you make the changes, so it stays 100% your work.
      </div>

      {/* Draft input */}
      <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Paste your finished essay or draft here…"
          className="h-44 w-full resize-y rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="button"
          onClick={() => draft.trim() && plan.mutate()}
          disabled={!draft.trim() || plan.isPending}
          className="mt-3 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-500 disabled:opacity-50 transition"
        >
          {plan.isPending ? "Thinking…" : "🎯 Get my revision plan"}
        </button>
      </div>

      {plan.isError && (
        <p className="rounded-lg bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-sm text-rose-600 dark:text-rose-300">
          {plan.error instanceof Error ? plan.error.message : "Something went wrong"}
        </p>
      )}

      {/* The plan */}
      {p && (
        <div className="space-y-4">
          {/* Current → target */}
          <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
            <div className="flex items-end justify-between">
              <div>
                <div className="text-xs text-slate-400">Right now</div>
                <div className="text-3xl font-extrabold text-slate-800 dark:text-white">
                  {p.currentGrade}
                </div>
              </div>
              <div className="text-slate-400">→</div>
              <div className="text-right">
                <div className="text-xs text-slate-400">Your target</div>
                <div className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                  {p.targetGrade}
                </div>
              </div>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
              <div
                className={`h-full rounded-full ${p.gap <= 0 ? "bg-emerald-500" : "bg-indigo-500"}`}
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
              {p.encouragement}
            </p>
            <span className="mt-2 inline-block rounded-full bg-slate-100 dark:bg-slate-700/60 px-2 py-0.5 text-[11px] text-slate-500 dark:text-slate-300">
              {p.source === "claude" ? "🟢 Coached by Claude" : "🧪 Coached by the engine"}
            </span>
          </div>

          {/* Strengths */}
          <div className="rounded-2xl bg-emerald-50/60 dark:bg-emerald-500/10 p-4 ring-1 ring-emerald-200 dark:ring-emerald-500/20">
            <h3 className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              ✅ What you're doing well
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-emerald-900 dark:text-emerald-200">
              {p.strengths.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </div>

          {/* Improvements — the star */}
          <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              🔧 How to reach your target ({p.improvements.length} things to improve)
            </h3>
            <ol className="mt-3 space-y-3">
              {p.improvements.map((imp, i) => (
                <li
                  key={i}
                  className="rounded-xl bg-slate-50 dark:bg-slate-900/50 p-3"
                >
                  <div className="flex items-baseline gap-2">
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      {i + 1}.
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {imp.area}
                    </span>
                  </div>
                  {imp.issue && (
                    <p className="mt-1 pl-5 text-sm text-slate-500 dark:text-slate-400">
                      {imp.issue}
                    </p>
                  )}
                  <p className="mt-1 pl-5 text-sm text-slate-700 dark:text-slate-200">
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">
                      Fix:
                    </span>{" "}
                    {imp.howToFix}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          {/* Guiding questions */}
          <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-4 ring-1 ring-slate-900/5 dark:ring-white/10">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              🤔 Ask yourself
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
              {p.guidingQuestions.map((q, i) => <li key={i}>{q}</li>)}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
