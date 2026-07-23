/**
 * ============================================================================
 *  ChecklistTab.tsx — the interactive checklist for one assignment.
 * ============================================================================
 *
 *  Features:
 *    • "Generate" builds a checklist from the rubric (or the assignment type).
 *    • Tick items off — progress bar updates and saves to the database.
 *    • Add your own items, or delete items.
 *
 *  All changes save to the backend and use React Query so the UI stays in sync.
 * ============================================================================
 */

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, type ChecklistItem } from "../lib/api";

export default function ChecklistTab({ assignmentId }: { assignmentId: string }) {
  const queryClient = useQueryClient();
  const [newItem, setNewItem] = useState("");
  const key = ["checklist", assignmentId];

  // Load the checklist for this assignment.
  const { data: items, isLoading } = useQuery({
    queryKey: key,
    queryFn: () =>
      apiFetch<ChecklistItem[]>(`/api/assignments/${assignmentId}/checklist`),
  });

  // Small helper to refresh the list after any change.
  const refresh = () => queryClient.invalidateQueries({ queryKey: key });

  // Generate (or regenerate) the whole checklist.
  const generate = useMutation({
    mutationFn: () =>
      apiFetch<{ usedRubric: boolean }>(
        `/api/assignments/${assignmentId}/checklist/generate`,
        { method: "POST" }
      ),
    onSuccess: refresh,
  });

  // Toggle one item's done state.
  const toggle = useMutation({
    mutationFn: (item: ChecklistItem) =>
      apiFetch(`/api/checklist/${item.id}`, {
        method: "PATCH",
        body: { done: !item.done },
      }),
    onSuccess: refresh,
  });

  // Add a manual item.
  const add = useMutation({
    mutationFn: (text: string) =>
      apiFetch(`/api/assignments/${assignmentId}/checklist`, {
        method: "POST",
        body: { text },
      }),
    onSuccess: () => {
      setNewItem("");
      refresh();
    },
  });

  // Delete an item.
  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/checklist/${id}`, { method: "DELETE" }),
    onSuccess: refresh,
  });

  const list = items ?? [];
  const doneCount = list.filter((i) => i.done).length;
  const percent = list.length ? Math.round((doneCount / list.length) * 100) : 0;

  if (isLoading) {
    return <div className="h-40 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-900/50" />;
  }

  // Empty state — offer to build the checklist.
  if (list.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
        <div className="text-4xl">✅</div>
        <h3 className="mt-2 font-semibold text-slate-800 dark:text-slate-100">
          No checklist yet
        </h3>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Build one automatically from the rubric (or from the assignment type).
        </p>
        <button
          type="button"
          onClick={() => generate.mutate()}
          disabled={generate.isPending}
          className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition"
        >
          {generate.isPending ? "Building…" : "✨ Generate checklist"}
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Progress bar */}
      <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-4 ring-1 ring-slate-900/5 dark:ring-white/10">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            Progress
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {doneCount} / {list.length} done ({percent}%)
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* The items */}
      <ul className="mt-4 space-y-2">
        {list.map((item) => (
          <li
            key={item.id}
            className="group flex items-center gap-3 rounded-xl bg-white/80 dark:bg-slate-800/60 px-4 py-3 ring-1 ring-slate-900/5 dark:ring-white/10"
          >
            <input
              type="checkbox"
              checked={item.done}
              onChange={() => toggle.mutate(item)}
              className="h-5 w-5 shrink-0 rounded accent-indigo-600"
            />
            <span
              className={`flex-1 text-sm ${
                item.done
                  ? "text-slate-400 line-through"
                  : "text-slate-800 dark:text-slate-100"
              }`}
            >
              {item.text}
            </span>
            {item.points !== null && (
              <span className="shrink-0 rounded-md bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                {item.points} pts
              </span>
            )}
            <button
              type="button"
              onClick={() => remove.mutate(item.id)}
              className="shrink-0 opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-500 transition"
              title="Remove item"
              aria-label="Remove item"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      {/* Add-your-own row */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (newItem.trim()) add.mutate(newItem.trim());
        }}
        className="mt-3 flex gap-2"
      >
        <input
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Add your own item…"
          className="flex-1 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={!newItem.trim() || add.isPending}
          className="rounded-xl bg-slate-800 dark:bg-slate-600 px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 transition"
        >
          Add
        </button>
      </form>

      {/* Regenerate (replaces the whole list) */}
      <button
        type="button"
        onClick={() => {
          if (confirm("Rebuild the checklist? This replaces the current items.")) {
            generate.mutate();
          }
        }}
        className="mt-3 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
      >
        🔄 Regenerate from rubric / type
      </button>
    </div>
  );
}
