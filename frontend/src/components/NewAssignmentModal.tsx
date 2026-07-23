/**
 * ============================================================================
 *  NewAssignmentModal.tsx — the "New Assignment" popup form.
 * ============================================================================
 *  A modal (popup window) that collects all the details for a new assignment
 *  and sends them to the backend. When it succeeds, we tell React Query to
 *  refresh the dashboard list so the new card appears instantly.
 *
 *  Props:
 *    onClose → called to close the popup (Cancel, X button, or after success)
 * ============================================================================
 */

import { useState } from "react";
import { motion } from "framer-motion";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiFetch,
  ApiError,
  ASSIGNMENT_TYPES,
  DIFFICULTIES,
  type Assignment,
  type ParsedAssignment,
} from "../lib/api";

type Props = { onClose: () => void };

// The form keeps everything as text while you type. We convert numbers/dates
// only when submitting. "form" holds the current value of every field.
type FormState = {
  title: string;
  subject: string;
  teacher: string;
  type: string;
  dueDate: string; // yyyy-mm-dd from the date picker
  difficulty: string;
  estimatedMinutes: string;
  targetGrade: string;
  instructions: string;
  rubric: string;
  notes: string;
};

const EMPTY_FORM: FormState = {
  title: "",
  subject: "",
  teacher: "",
  type: "Other",
  dueDate: "",
  difficulty: "Medium",
  estimatedMinutes: "",
  targetGrade: "",
  instructions: "",
  rubric: "",
  notes: "",
};

export default function NewAssignmentModal({ onClose }: Props) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();

  // Helper to update a single field.
  function set<K extends keyof FormState>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  // The mutation = "an action that changes data on the server".
  const createMutation = useMutation({
    mutationFn: async () => {
      // Build the payload. Only include optional fields if they were filled in.
      const payload: Record<string, unknown> = {
        title: form.title,
        subject: form.subject || "General",
        teacher: form.teacher,
        type: form.type,
        difficulty: form.difficulty,
        instructions: form.instructions,
        rubric: form.rubric,
        notes: form.notes,
      };
      if (form.dueDate) payload.dueDate = form.dueDate;
      if (form.estimatedMinutes)
        payload.estimatedMinutes = Number(form.estimatedMinutes);
      if (form.targetGrade) payload.targetGrade = Number(form.targetGrade);

      return apiFetch<Assignment>("/api/assignments", {
        method: "POST",
        body: payload,
      });
    },
    onSuccess: () => {
      // Tell React Query the assignments list is now out of date → it refetches.
      queryClient.invalidateQueries({ queryKey: ["assignments"] });
      onClose();
    },
    onError: (err) => {
      if (err instanceof ApiError && err.issues.length > 0) {
        setError(err.issues.map((i) => `${i.field}: ${i.message}`).join(" · "));
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong");
      }
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); // stop the browser from reloading the page
    setError("");
    if (!form.title.trim()) {
      setError("Please enter a title.");
      return;
    }
    createMutation.mutate();
  }

  // Track whether the auto-fill is running.
  const [autofilling, setAutofilling] = useState(false);

  // ✨ Auto-fill: run the Instructions text through the NLP parser and fill
  // in the form fields from what it extracts. Reuses the Phase 4 parser.
  async function handleAutofill() {
    if (!form.instructions.trim()) {
      setError("Paste the teacher's instructions first, then Auto-fill.");
      return;
    }
    setError("");
    setAutofilling(true);
    try {
      const p = await apiFetch<ParsedAssignment>("/api/parser/parse", {
        method: "POST",
        body: { text: form.instructions },
      });
      // Fill fields from the parsed result. We keep anything you already typed
      // for the title/rubric so we never overwrite your own work.
      setForm((f) => ({
        ...f,
        title: f.title.trim() || p.title,
        subject: p.subject,
        type: p.type,
        difficulty: p.difficulty,
        dueDate: p.dueDate ?? f.dueDate,
        estimatedMinutes: String(p.estimatedMinutes),
        rubric: f.rubric.trim() || p.gradingCriteria.join("\n"),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Auto-fill failed");
    } finally {
      setAutofilling(false);
    }
  }

  // Shared styling for inputs (so we don't repeat it 10 times).
  const inputClass =
    "mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500";
  const labelClass =
    "text-sm font-medium text-slate-700 dark:text-slate-300";

  return (
    // Backdrop: a dark, blurred overlay behind the popup. Clicking it closes.
    // motion.div fades the backdrop in; the panel scales up gently.
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      {/* The popup panel. stopPropagation = clicking inside does NOT close it. */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: "easeOut" }}
        className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-800 shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-900/5 dark:border-white/10 px-6 py-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            ✏️ New Assignment
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xl leading-none"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* The form */}
        <form onSubmit={handleSubmit} className="px-6 py-5">
          {/* Title (full width, required) */}
          <label className="block">
            <span className={labelClass}>
              Title <span className="text-rose-500">*</span>
            </span>
            <input
              className={inputClass}
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. Essay on The Outsiders"
              autoFocus
            />
          </label>

          {/* Two-column grid for the shorter fields */}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={labelClass}>Subject</span>
              <input
                className={inputClass}
                value={form.subject}
                onChange={(e) => set("subject", e.target.value)}
                placeholder="English"
              />
            </label>

            <label className="block">
              <span className={labelClass}>Teacher</span>
              <input
                className={inputClass}
                value={form.teacher}
                onChange={(e) => set("teacher", e.target.value)}
                placeholder="Ms. Rivera"
              />
            </label>

            <label className="block">
              <span className={labelClass}>Assignment type</span>
              <select
                className={inputClass}
                value={form.type}
                onChange={(e) => set("type", e.target.value)}
              >
                {ASSIGNMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className={labelClass}>Due date</span>
              <input
                type="date"
                className={inputClass}
                value={form.dueDate}
                onChange={(e) => set("dueDate", e.target.value)}
              />
            </label>

            <label className="block">
              <span className={labelClass}>Difficulty</span>
              <select
                className={inputClass}
                value={form.difficulty}
                onChange={(e) => set("difficulty", e.target.value)}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className={labelClass}>Estimated time (minutes)</span>
              <input
                type="number"
                min={0}
                className={inputClass}
                value={form.estimatedMinutes}
                onChange={(e) => set("estimatedMinutes", e.target.value)}
                placeholder="120"
              />
            </label>

            <label className="block">
              <span className={labelClass}>Target grade (0–100)</span>
              <input
                type="number"
                min={0}
                max={100}
                className={inputClass}
                value={form.targetGrade}
                onChange={(e) => set("targetGrade", e.target.value)}
                placeholder="90"
              />
            </label>
          </div>

          {/* Big text areas */}
          <label className="mt-4 block">
            <span className={labelClass}>Instructions</span>
            <textarea
              className={`${inputClass} h-24 resize-y`}
              value={form.instructions}
              onChange={(e) => set("instructions", e.target.value)}
              placeholder="Paste what the teacher wrote here…"
            />
          </label>

          {/* ✨ Auto-fill button — reads the instructions with the NLP parser
              and fills in the fields above for you. */}
          <button
            type="button"
            onClick={handleAutofill}
            disabled={autofilling}
            className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 dark:border-indigo-500/40 bg-indigo-50 dark:bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 disabled:opacity-50 transition"
          >
            {autofilling ? "Reading…" : "✨ Auto-fill from instructions"}
          </button>

          <label className="mt-4 block">
            <span className={labelClass}>Rubric</span>
            <textarea
              className={`${inputClass} h-20 resize-y`}
              value={form.rubric}
              onChange={(e) => set("rubric", e.target.value)}
              placeholder="Paste the grading criteria here (if any)…"
            />
          </label>

          <label className="mt-4 block">
            <span className={labelClass}>Notes</span>
            <textarea
              className={`${inputClass} h-16 resize-y`}
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Your own private notes…"
            />
          </label>

          {/* Error message, if any */}
          {error && (
            <p className="mt-4 rounded-lg bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-sm text-rose-600 dark:text-rose-300">
              {error}
            </p>
          )}

          {/* Buttons */}
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-500 disabled:opacity-50 transition"
            >
              {createMutation.isPending ? "Creating…" : "Create Assignment"}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
