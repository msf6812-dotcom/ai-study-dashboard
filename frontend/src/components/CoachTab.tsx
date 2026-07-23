/**
 * ============================================================================
 *  CoachTab.tsx — the "Coach Me" study-plan view (Phase 7).
 * ============================================================================
 *
 *  Click "Coach me" and the backend returns a full study plan. We show it in
 *  friendly sections: explanation, tasks (with time), a day-by-day schedule,
 *  brainstorming, an outline, research topics, and practice questions.
 * ============================================================================
 */

import { useMutation } from "@tanstack/react-query";
import { apiFetch, type Coaching } from "../lib/api";
import { formatMinutes } from "../lib/dates";

export default function CoachTab({ assignmentId }: { assignmentId: string }) {
  const coach = useMutation({
    mutationFn: () =>
      apiFetch<Coaching>(`/api/assignments/${assignmentId}/coach`, {
        method: "POST",
      }),
  });

  const c = coach.data;

  return (
    <div>
      {/* Intro + button */}
      {!c && (
        <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 p-6 text-center text-white shadow-lg">
          <div className="text-4xl">🧠</div>
          <h3 className="mt-2 text-lg font-bold">Your AI Study Coach</h3>
          <p className="mt-1 text-sm text-indigo-100">
            I'll explain this assignment, break it into steps, and build you a
            study plan — I coach you, I don't do it for you.
          </p>
          <button
            type="button"
            onClick={() => coach.mutate()}
            disabled={coach.isPending}
            className="mt-4 rounded-xl bg-white px-6 py-2.5 text-sm font-bold text-indigo-700 shadow hover:bg-indigo-50 disabled:opacity-60 transition"
          >
            {coach.isPending ? "Thinking…" : "✨ Coach me"}
          </button>
        </div>
      )}

      {coach.isError && (
        <p className="mt-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-sm text-rose-600 dark:text-rose-300">
          {coach.error instanceof Error ? coach.error.message : "Coach failed"}
        </p>
      )}

      {/* The plan */}
      {c && (
        <div className="space-y-4">
          {/* source badge + re-run */}
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-slate-100 dark:bg-slate-700/60 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-300">
              {c.source === "claude" ? "🟢 Coached by Claude" : "🧪 Coached by the study engine"}
            </span>
            <button
              type="button"
              onClick={() => coach.mutate()}
              disabled={coach.isPending}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50"
            >
              {coach.isPending ? "…" : "🔄 Coach again"}
            </button>
          </div>

          {/* Explanation */}
          <Section title="💡 In simple words">
            <p className="text-sm text-slate-700 dark:text-slate-200">
              {c.explanation}
            </p>
          </Section>

          {/* What the teacher wants */}
          <Section title="🎯 What your teacher wants">
            <p className="text-sm text-slate-700 dark:text-slate-200">
              {c.whatTeacherWants}
            </p>
          </Section>

          {/* Tasks with time */}
          <Section title="🪜 Break it into tasks">
            <ol className="space-y-2">
              {c.tasks.map((t, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-sm"
                >
                  <span className="text-slate-700 dark:text-slate-200">
                    <span className="mr-2 font-semibold text-indigo-600 dark:text-indigo-400">
                      {i + 1}.
                    </span>
                    {t.title}
                  </span>
                  <span className="shrink-0 text-xs font-medium text-slate-400">
                    ~{formatMinutes(t.minutes)}
                  </span>
                </li>
              ))}
            </ol>
          </Section>

          {/* Schedule */}
          <Section title="🗓️ Your study schedule">
            <ul className="space-y-2">
              {c.schedule.map((s, i) => (
                <li key={i} className="text-sm">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {s.day}:
                  </span>{" "}
                  <span className="text-slate-600 dark:text-slate-300">
                    {s.focus}
                  </span>
                </li>
              ))}
            </ul>
          </Section>

          {/* Two-column idea lists */}
          <div className="grid gap-4 sm:grid-cols-2">
            <ListSection title="🌱 Brainstorm" items={c.brainstorm} />
            <ListSection title="📑 Outline" items={c.outline} ordered />
            <ListSection title="🔍 Research topics" items={c.research} />
            <ListSection title="❓ Practice questions" items={c.practiceQuestions} />
          </div>
        </div>
      )}
    </div>
  );
}

// A titled white card.
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-4 ring-1 ring-slate-900/5 dark:ring-white/10">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        {title}
      </h3>
      <div className="mt-2">{children}</div>
    </div>
  );
}

// A titled card containing a bullet or numbered list.
function ListSection({
  title,
  items,
  ordered,
}: {
  title: string;
  items: string[];
  ordered?: boolean;
}) {
  const ListTag = ordered ? "ol" : "ul";
  return (
    <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-4 ring-1 ring-slate-900/5 dark:ring-white/10">
      <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        {title}
      </h3>
      <ListTag
        className={`mt-2 space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300 ${
          ordered ? "list-decimal" : "list-disc"
        }`}
      >
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ListTag>
    </div>
  );
}
