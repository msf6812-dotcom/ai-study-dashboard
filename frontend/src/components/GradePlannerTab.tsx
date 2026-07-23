/**
 * ============================================================================
 *  GradePlannerTab.tsx — plan the path to your target grade (Phase 8).
 * ============================================================================
 *
 *  Shows:
 *    • the grade you're aiming for (you can change it)
 *    • your current predicted grade (from the last Draft Review)
 *    • a progress bar toward your goal + how likely you are to reach it
 *    • the biggest things to improve (your unchecked checklist items)
 * ============================================================================
 */

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, type Assignment, type ChecklistItem } from "../lib/api";

const TARGET_OPTIONS = [70, 75, 80, 85, 90, 95, 100];

export default function GradePlannerTab({
  assignmentId,
}: {
  assignmentId: string;
}) {
  const queryClient = useQueryClient();

  const { data: a } = useQuery({
    queryKey: ["assignment", assignmentId],
    queryFn: () => apiFetch<Assignment>(`/api/assignments/${assignmentId}`),
  });

  const { data: checklist } = useQuery({
    queryKey: ["checklist", assignmentId],
    queryFn: () =>
      apiFetch<ChecklistItem[]>(`/api/assignments/${assignmentId}/checklist`),
  });

  const [actualInput, setActualInput] = useState("");

  // Change the target grade.
  const setTarget = useMutation({
    mutationFn: (targetGrade: number) =>
      apiFetch(`/api/assignments/${assignmentId}`, {
        method: "PATCH",
        body: { targetGrade },
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["assignment", assignmentId] }),
  });

  // Save the actual grade the student received.
  const setActual = useMutation({
    mutationFn: (actualGrade: number) =>
      apiFetch(`/api/assignments/${assignmentId}`, {
        method: "PATCH",
        body: { actualGrade },
      }),
    onSuccess: () => {
      setActualInput("");
      queryClient.invalidateQueries({ queryKey: ["assignment", assignmentId] });
      // Analytics uses actual grades, so refresh those too.
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
  });

  if (!a) {
    return <div className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-900/50" />;
  }

  const target = a.targetGrade ?? 90;
  const predicted = a.predictedGrade; // may be null if no review yet
  const improvements = (checklist ?? []).filter((i) => !i.done);

  // Work out the gap, progress, likelihood, and effort.
  const gap = predicted !== null ? target - predicted : null;
  const percent =
    predicted !== null ? Math.min(100, Math.round((predicted / target) * 100)) : 0;

  let likelihood = "Run a Draft Review to get a prediction.";
  let effort = "—";
  if (gap !== null) {
    if (gap <= 0) {
      likelihood = "🎉 On track! You're already at or above your goal.";
      effort = "Just keep it up";
    } else if (gap <= 5) {
      likelihood = "🟢 Very likely — you're close! A little polish should do it.";
      effort = "A little polish";
    } else if (gap <= 15) {
      likelihood = "🟡 Reachable — focus on the improvements below.";
      effort = "Some focused work";
    } else {
      likelihood = "🟠 A stretch — but doable with solid effort on the items below.";
      effort = "A lot of focused effort";
    }
  }

  return (
    <div className="space-y-4">
      {/* Target selector */}
      <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
        <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          What grade are you aiming for?
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          {TARGET_OPTIONS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setTarget.mutate(g)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                target === g
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Enter the real grade once you get it back */}
      <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
        <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Got your grade back?
        </label>
        <p className="text-xs text-slate-400">
          Enter it so the Analytics page can compare predicted vs. actual.
        </p>
        <div className="mt-2 flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={100}
            value={actualInput}
            onChange={(e) => setActualInput(e.target.value)}
            placeholder={a.actualGrade !== null ? String(a.actualGrade) : "e.g. 88"}
            className="w-28 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="button"
            onClick={() => actualInput && setActual.mutate(Number(actualInput))}
            disabled={!actualInput || setActual.isPending}
            className="rounded-xl bg-slate-800 dark:bg-slate-600 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 transition"
          >
            Save grade
          </button>
          {a.actualGrade !== null && (
            <span className="text-sm text-emerald-600 dark:text-emerald-400">
              ✅ Got {a.actualGrade}
            </span>
          )}
        </div>
      </div>

      {/* Prediction vs target */}
      <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-xs text-slate-400">Predicted</div>
            <div className="text-4xl font-extrabold text-slate-800 dark:text-white">
              {predicted !== null ? predicted : "—"}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">Target</div>
            <div className="text-4xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {target}
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div
            className={`h-full rounded-full transition-all ${
              gap !== null && gap <= 0 ? "bg-emerald-500" : "bg-indigo-500"
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>

        <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
          {likelihood}
        </p>
        {gap !== null && gap > 0 && (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            You're about <strong>{gap}</strong> point{gap === 1 ? "" : "s"} away.
            Effort needed: <strong>{effort}</strong>.
          </p>
        )}
      </div>

      {/* Biggest improvements = unchecked checklist items */}
      <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          📈 Biggest ways to raise your grade
        </h3>
        {improvements.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {checklist && checklist.length > 0
              ? "You've finished every checklist item — great job! 🎉"
              : "Build a checklist first (Checklist tab) to see improvement ideas here."}
          </p>
        ) : (
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
            {improvements.map((i) => (
              <li key={i.id}>
                {i.text}
                {i.points !== null && (
                  <span className="ml-1 text-xs text-indigo-500">
                    ({i.points} pts)
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {predicted === null && (
        <p className="text-center text-xs text-slate-400">
          💡 Go to the <strong>Draft Review</strong> tab and review a draft to
          get your predicted grade.
        </p>
      )}
    </div>
  );
}
