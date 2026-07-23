/**
 * ============================================================================
 *  WritingProfilePage.tsx — analyze the student's own writing style.
 * ============================================================================
 *
 *  Add samples of your OWN writing, and the app measures your style (sentence
 *  length, vocabulary, reading level, tone…). It also explains HOW it did it.
 *
 *  The AI uses this to match its EXPLANATIONS to your level — it never copies
 *  your voice or writes your assignments for you.
 * ============================================================================
 */

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  apiFetch,
  type WritingProfile,
  type WritingSampleInfo,
} from "../lib/api";

export default function WritingProfilePage() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const { data: profile } = useQuery({
    queryKey: ["writing-profile"],
    queryFn: () => apiFetch<WritingProfile>("/api/writing/profile"),
  });
  const { data: samples } = useQuery({
    queryKey: ["writing-samples"],
    queryFn: () => apiFetch<WritingSampleInfo[]>("/api/writing/samples"),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["writing-profile"] });
    queryClient.invalidateQueries({ queryKey: ["writing-samples"] });
  };

  const addSample = useMutation({
    mutationFn: () =>
      apiFetch("/api/writing/samples", {
        method: "POST",
        body: { title: title.trim() || undefined, text },
      }),
    onSuccess: () => {
      setTitle("");
      setText("");
      setError("");
      refresh();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Failed to add"),
  });

  const removeSample = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/writing/samples/${id}`, { method: "DELETE" }),
    onSuccess: refresh,
  });

  const hasProfile = (profile?.sampleCount ?? 0) > 0;

  return (
    <div className="mx-auto max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-xl">
          ✍️
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Your Writing Profile
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add your own writing → the app learns your style.
          </p>
        </div>
      </div>

      {/* Add-a-sample form */}
      <div className="mt-5 rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
        <label className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Add a writing sample (something you wrote)
        </label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional) — e.g. 'My book report'"
          className="mt-2 w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste a paragraph or two of your own writing…"
          className="mt-2 h-32 w-full resize-y rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        {error && (
          <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{error}</p>
        )}
        <button
          type="button"
          onClick={() => text.trim() && addSample.mutate()}
          disabled={!text.trim() || addSample.isPending}
          className="mt-3 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-500 disabled:opacity-50 transition"
        >
          {addSample.isPending ? "Analyzing…" : "✨ Analyze & add"}
        </button>
      </div>

      {/* The profile results */}
      {hasProfile && profile && (
        <div className="mt-5">
          <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-5 text-white shadow-lg">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-100">
              Your style
            </p>
            <p className="mt-1 text-sm">{profile.styleSummary}</p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Metric label="Tone" value={profile.tone || "—"} />
            <Metric
              label="Reading level"
              value={`Grade ${Math.round(profile.readingLevel)}`}
            />
            <Metric
              label="Avg sentence"
              value={`${profile.avgSentenceLength} words`}
            />
            <Metric
              label="Vocabulary"
              value={`${Math.round(profile.vocabularyRichness * 100)}% varied`}
            />
            <Metric
              label="Avg paragraph"
              value={`${profile.avgParagraphSentences} sentences`}
            />
            <Metric label="Words analyzed" value={`${profile.wordsAnalyzed}`} />
          </div>
        </div>
      )}

      {/* Samples list */}
      {samples && samples.length > 0 && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
            Your samples ({samples.length})
          </h3>
          <ul className="mt-2 space-y-2">
            {samples.map((s) => (
              <li
                key={s.id}
                className="flex items-start gap-3 rounded-xl bg-white/80 dark:bg-slate-800/60 p-3 ring-1 ring-slate-900/5 dark:ring-white/10"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-100">
                    {s.title}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      · {s.wordCount} words
                    </span>
                  </div>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {s.preview}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeSample.mutate(s.id)}
                  className="text-slate-400 hover:text-rose-500"
                  aria-label="Delete sample"
                >
                  🗑️
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* "How this was made" — the spec asks us to explain this */}
      <div className="mt-6 rounded-2xl border border-slate-200 dark:border-slate-700 p-5">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          🔬 How your profile is made
        </h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          When you add a sample, the app measures real properties of your text —
          no AI needed:
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
          <li>
            <strong>Sentence length</strong> — it counts words and sentences.
          </li>
          <li>
            <strong>Vocabulary</strong> — how many <em>different</em> words you use.
          </li>
          <li>
            <strong>Reading level</strong> — the <em>Flesch–Kincaid</em> formula
            (the same one word processors use), from sentence length and syllables.
          </li>
          <li>
            <strong>Tone</strong> — clues like contractions, exclamation marks, and
            sentence length.
          </li>
        </ul>
        <p className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          🔒 Your writing profile only helps the AI match the <em>reading level</em>
          {" "}of its explanations to you. It never copies your voice or writes your
          assignments for you.
        </p>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/80 dark:bg-slate-800/60 px-3 py-3 text-center ring-1 ring-slate-900/5 dark:ring-white/10">
      <div className="text-[11px] uppercase tracking-wide text-slate-400">
        {label}
      </div>
      <div className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">
        {value}
      </div>
    </div>
  );
}
