/**
 * ============================================================================
 *  AiPlaygroundPage.tsx — see and test the AI Service Layer (Phase 3).
 * ============================================================================
 *
 *  Two jobs:
 *    1. Show which AI "brain" is active (Mock or real Claude) via /api/ai/status.
 *    2. Let you type a question and get an answer via /api/ai/ask.
 *
 *  This page is mostly for demonstrating the architecture in your presentation:
 *  "Here's my swappable AI layer — the same UI works whether it's talking to a
 *  free mock or the real Claude, because they share one interface."
 * ============================================================================
 */

import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiFetch } from "../lib/api";

// Shapes of the two API responses.
type AiStatus = { provider: string; ready: boolean; model: string | null };
type AiAnswer = { reply: string; provider: string };

export default function AiPlaygroundPage() {
  const [prompt, setPrompt] = useState("");

  // 1) Which provider is active? (cached by React Query)
  const { data: status } = useQuery({
    queryKey: ["ai-status"],
    queryFn: () => apiFetch<AiStatus>("/api/ai/status"),
  });

  // 2) The "ask" action.
  const ask = useMutation({
    mutationFn: (question: string) =>
      apiFetch<AiAnswer>("/api/ai/ask", {
        method: "POST",
        body: { prompt: question },
      }),
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (prompt.trim()) ask.mutate(prompt.trim());
  }

  // Friendly label + color for the provider badge.
  const isClaude = status?.provider === "anthropic";
  const badge = isClaude
    ? {
        text: `Live Claude${status?.model ? ` · ${status.model}` : ""}`,
        cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300",
        emoji: "🟢",
      }
    : {
        text: "Mock AI (free)",
        cls: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300",
        emoji: "🧪",
      };

  return (
    <div className="mx-auto max-w-2xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-xl">
          🤖
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            AI Playground
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Test the swappable AI Service Layer.
          </p>
        </div>
      </div>

      {/* Active-provider badge */}
      <div className="mt-4">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${badge.cls}`}
        >
          {badge.emoji} Active brain: {badge.text}
        </span>
      </div>

      {/* Ask form */}
      <form
        onSubmit={handleSubmit}
        className="mt-5 rounded-2xl bg-white/80 dark:bg-slate-800/60 backdrop-blur shadow ring-1 ring-slate-900/5 dark:ring-white/10 p-5"
      >
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          Ask your study coach a question
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. How should I start an essay about my summer?"
          className="mt-2 h-28 w-full resize-y rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <div className="mt-3 flex items-center gap-3">
          <button
            type="submit"
            disabled={ask.isPending || !prompt.trim()}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-500 disabled:opacity-50 transition"
          >
            {ask.isPending ? "Thinking…" : "Ask the AI"}
          </button>
          {ask.isError && (
            <span className="text-sm text-rose-600 dark:text-rose-400">
              {ask.error instanceof Error ? ask.error.message : "Something went wrong"}
            </span>
          )}
        </div>
      </form>

      {/* Answer */}
      {ask.data && (
        <div className="mt-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-500/10 ring-1 ring-indigo-200 dark:ring-indigo-500/20 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-500 dark:text-indigo-300">
            Coach says
          </p>
          {/* whitespace-pre-wrap keeps the AI's line breaks and lists readable */}
          <p className="mt-2 whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-100">
            {ask.data.reply}
          </p>
        </div>
      )}

      {/* Teaching note */}
      <p className="mt-6 text-xs text-slate-400 dark:text-slate-500">
        💡 Same page, same code — whether the answer comes from the free Mock
        brain or the real Claude brain. That's the swappable AI Service Layer.
      </p>
    </div>
  );
}
