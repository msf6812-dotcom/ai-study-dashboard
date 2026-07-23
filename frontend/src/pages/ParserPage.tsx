/**
 * ============================================================================
 *  ParserPage.tsx — the NLP demo: messy text in, structured data out.
 * ============================================================================
 *
 *  Layout: two columns side by side (stacked on mobile).
 *    LEFT  → paste the teacher's raw instructions
 *    RIGHT → the structured result the NLP engine extracted
 *
 *  This is a great page to show in your presentation: "Watch the computer READ
 *  the instructions and pull out the important parts automatically."
 * ============================================================================
 */

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiFetch, type ParsedAssignment } from "../lib/api";
import { formatMinutes } from "../lib/dates";

// A ready-made messy example so the page is fun to try immediately.
const EXAMPLE = `Write a 5-paragraph persuasive essay about The Outsiders.
It is due Friday, March 6. You must include a clear thesis, at least 3 quotes from the book, and a works cited page.
This assignment is worth 50 points.
Grading rubric: thesis (10 pts), evidence (20 pts), grammar & spelling (10 pts), citations (10 pts).
Remember to research your topic and cite all your sources.`;

export default function ParserPage() {
  const [text, setText] = useState("");
  const [showJson, setShowJson] = useState(false);

  const parse = useMutation({
    mutationFn: (input: string) =>
      apiFetch<ParsedAssignment>("/api/parser/parse", {
        method: "POST",
        body: { text: input },
      }),
  });

  const result = parse.data;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-xl">
          🔎
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Assignment Parser (NLP)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Paste messy instructions → get clean, structured data.
          </p>
        </div>
      </div>

      {/* Two columns */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* LEFT: raw input */}
        <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 backdrop-blur shadow ring-1 ring-slate-900/5 dark:ring-white/10 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              1. Original text
            </h3>
            <button
              type="button"
              onClick={() => setText(EXAMPLE)}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Load example
            </button>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste your teacher's instructions here…"
            className="mt-2 h-64 w-full resize-y rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="button"
            onClick={() => text.trim() && parse.mutate(text.trim())}
            disabled={parse.isPending || !text.trim()}
            className="mt-3 w-full rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-500 disabled:opacity-50 transition"
          >
            {parse.isPending ? "Reading…" : "⬇ Parse it"}
          </button>
        </div>

        {/* RIGHT: structured output */}
        <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 backdrop-blur shadow ring-1 ring-slate-900/5 dark:ring-white/10 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              2. Structured result
            </h3>
            {result && (
              <button
                type="button"
                onClick={() => setShowJson((v) => !v)}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {showJson ? "Show pretty" : "Show raw JSON"}
              </button>
            )}
          </div>

          {/* Empty state */}
          {!result && !parse.isPending && (
            <div className="mt-6 flex h-56 items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-400">
              The extracted details will appear here.
            </div>
          )}

          {/* Loading state */}
          {parse.isPending && (
            <div className="mt-6 h-56 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-900/50" />
          )}

          {/* Result */}
          {result && !showJson && <PrettyResult r={result} />}
          {result && showJson && (
            <pre className="mt-3 max-h-72 overflow-auto rounded-xl bg-slate-900 p-3 text-xs text-emerald-300">
              {JSON.stringify(result, null, 2)}
            </pre>
          )}
        </div>
      </div>

      <p className="mt-6 text-xs text-slate-400 dark:text-slate-500">
        🧠 This runs a <strong>rule-based NLP engine</strong> (keyword + pattern
        matching) — 100% free and offline. It's not perfect, which is exactly why
        the AI Coach can refine it later.
      </p>
    </div>
  );
}

// A friendly "cards" view of the parsed result.
function PrettyResult({ r }: { r: ParsedAssignment }) {
  const dueLabel = r.dueDate
    ? new Date(r.dueDate + "T00:00:00").toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Not found";

  return (
    <div className="mt-3 space-y-3 text-sm">
      {/* Quick facts */}
      <div className="grid grid-cols-2 gap-2">
        <Fact label="Type" value={r.type} />
        <Fact label="Subject" value={r.subject} />
        <Fact label="Difficulty" value={r.difficulty} />
        <Fact label="Est. time" value={formatMinutes(r.estimatedMinutes) ?? "—"} />
        <Fact label="Due date" value={dueLabel} />
        <Fact label="Has rubric" value={r.hasRubric ? "Yes ✅" : "No"} />
      </div>

      <ListBlock title="📋 Deliverables" items={r.deliverables} />
      {r.materials.length > 0 && (
        <ListBlock title="🎒 Materials" items={r.materials} />
      )}
      {r.gradingCriteria.length > 0 && (
        <ListBlock title="✅ Grading criteria" items={r.gradingCriteria} />
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 dark:bg-slate-900/50 px-3 py-2">
      <div className="text-[11px] uppercase tracking-wide text-slate-400">
        {label}
      </div>
      <div className="font-medium text-slate-800 dark:text-slate-100">
        {value}
      </div>
    </div>
  );
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) {
    return (
      <div>
        <div className="font-semibold text-slate-700 dark:text-slate-200">
          {title}
        </div>
        <p className="text-xs text-slate-400">None detected.</p>
      </div>
    );
  }
  return (
    <div>
      <div className="font-semibold text-slate-700 dark:text-slate-200">
        {title}
      </div>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-300">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
