/**
 * ============================================================================
 *  AssignmentCard.tsx — one assignment shown as a card on the dashboard.
 * ============================================================================
 *  A "component" that receives an assignment plus two callbacks:
 *    • onStatusChange → when the user picks a new status from the dropdown
 *    • onDelete       → when the user clicks the trash button
 *
 *  It shows all the key info and highlights the due-date badge by urgency.
 * ============================================================================
 */

import {
  STATUSES,
  TYPE_EMOJI,
  type Assignment,
} from "../lib/api";
import { dueUrgency, formatDueDate, formatMinutes } from "../lib/dates";

// Colors for each due-date urgency level.
const URGENCY_STYLES: Record<string, string> = {
  overdue:
    "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300 ring-1 ring-rose-400/40",
  due24:
    "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300 ring-1 ring-orange-400/40",
  due48:
    "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  normal: "bg-slate-100 text-slate-600 dark:bg-slate-700/50 dark:text-slate-300",
  none: "bg-slate-100 text-slate-500 dark:bg-slate-700/50 dark:text-slate-400",
};

// A colored dot for each status.
const STATUS_DOT: Record<string, string> = {
  "Not Started": "bg-slate-400",
  "In Progress": "bg-blue-500",
  "Waiting for Review": "bg-purple-500",
  "Ready to Submit": "bg-amber-500",
  Completed: "bg-emerald-500",
};

// A color for each difficulty label.
const DIFFICULTY_STYLES: Record<string, string> = {
  Easy: "text-emerald-600 dark:text-emerald-400",
  Medium: "text-amber-600 dark:text-amber-400",
  Hard: "text-rose-600 dark:text-rose-400",
};

type Props = {
  assignment: Assignment;
  onStatusChange: (id: string, status: string) => void;
  onDelete: (id: string) => void;
  onOpen: (id: string) => void;
};

export default function AssignmentCard({
  assignment: a,
  onStatusChange,
  onDelete,
  onOpen,
}: Props) {
  const urgency = dueUrgency(a.dueDate);
  const time = formatMinutes(a.estimatedMinutes);

  return (
    // Clicking the card opens its workspace. The status dropdown and trash
    // button call stopPropagation so they DON'T also open the workspace.
    <div
      onClick={() => onOpen(a.id)}
      className="group relative flex cursor-pointer flex-col rounded-2xl bg-white/90 dark:bg-slate-800/70 p-4 shadow-sm ring-1 ring-slate-900/5 dark:ring-white/10 transition hover:shadow-md hover:-translate-y-0.5"
    >
      {/* Top row: subject + emoji, and the delete button */}
      <div className="flex items-start justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
          <span>{TYPE_EMOJI[a.type] ?? "📌"}</span>
          {a.subject}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(a.id);
          }}
          className="opacity-0 group-hover:opacity-100 transition text-slate-400 hover:text-rose-500"
          title="Delete assignment"
          aria-label="Delete assignment"
        >
          🗑️
        </button>
      </div>

      {/* Title + teacher */}
      <h3 className="mt-2 font-semibold leading-snug text-slate-900 dark:text-white">
        {a.title}
      </h3>
      {a.teacher && (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {a.teacher}
        </p>
      )}

      {/* Due date badge */}
      <div className="mt-3">
        <span
          className={`inline-block rounded-lg px-2.5 py-1 text-xs font-medium ${URGENCY_STYLES[urgency]}`}
        >
          {formatDueDate(a.dueDate)}
        </span>
      </div>

      {/* Little facts grid */}
      <div className="mt-3 grid grid-cols-2 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
        <span>📚 {a.type}</span>
        <span className={DIFFICULTY_STYLES[a.difficulty] ?? ""}>
          💪 {a.difficulty}
        </span>
        {time && <span>⏱️ {time}</span>}
        {a.targetGrade !== null && <span>🎯 Target {a.targetGrade}</span>}
        {a.predictedGrade !== null && (
          <span>🔮 Predicted {a.predictedGrade}</span>
        )}
        {a.actualGrade !== null && <span>✅ Got {a.actualGrade}</span>}
      </div>

      {/* Bottom: status selector (stopPropagation so it doesn't open the card) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mt-4 flex items-center gap-2 border-t border-slate-900/5 dark:border-white/10 pt-3"
      >
        <span
          className={`h-2.5 w-2.5 shrink-0 rounded-full ${
            STATUS_DOT[a.status] ?? "bg-slate-400"
          }`}
        />
        <select
          value={a.status}
          onChange={(e) => onStatusChange(a.id, e.target.value)}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
