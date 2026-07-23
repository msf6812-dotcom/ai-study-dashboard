/**
 * ============================================================================
 *  ProfilePage.tsx — the Student Profile screen (Phase 1).
 * ============================================================================
 *
 *  WHAT THIS PAGE DOES:
 *    1. On load  → GET /api/profile  → fill the form with saved values.
 *    2. On save  → PUT /api/profile  → backend validates (Zod) → database.
 *    3. Shows clear loading / saving / saved / error states.
 *
 *  Later, the AI Coach reads this profile to adapt its explanations to YOU
 *  (your level + preferred styles). That's why this page exists first.
 * ============================================================================
 */

import { useEffect, useState } from "react";
import { apiFetch, ApiError, type StudentProfile } from "../lib/api";

// The choices we offer. Kept in arrays so the UI and the backend stay in sync.
const LEARNING_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
const EXPLANATION_STYLES = [
  { id: "Simple", emoji: "💬", blurb: "Short and plain" },
  { id: "Detailed", emoji: "🔍", blurb: "The how and why" },
  { id: "Visual", emoji: "📊", blurb: "Diagrams & pictures" },
  { id: "Step-by-step", emoji: "🪜", blurb: "Numbered steps" },
] as const;

type SaveState = "idle" | "saving" | "saved" | "error";

export default function ProfilePage() {
  // ---- state: the form's current values (starts null until loaded) ----
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loadError, setLoadError] = useState("");

  // ---- state: saving status + any error message from the backend ----
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState("");

  // 1) LOAD the profile once when the page appears.
  useEffect(() => {
    apiFetch<StudentProfile>("/api/profile")
      .then(setProfile)
      .catch((err) =>
        setLoadError(err instanceof Error ? err.message : "Failed to load")
      );
  }, []);

  // Small helper: update ONE field of the profile in local state.
  // The <K extends keyof StudentProfile> part means: "K must be a real field
  // name, and value must be the right type for that field." TypeScript magic!
  function setField<K extends keyof StudentProfile>(
    key: K,
    value: StudentProfile[K]
  ) {
    if (!profile) return;
    setProfile({ ...profile, [key]: value });
    setSaveState("idle"); // there are unsaved changes now
  }

  // Toggle one explanation style on/off (it's a multi-select).
  function toggleStyle(styleId: string) {
    if (!profile) return;
    const has = profile.explanationStyles.includes(styleId);
    const next = has
      ? profile.explanationStyles.filter((s) => s !== styleId)
      : [...profile.explanationStyles, styleId];
    // Don't allow removing the LAST style — the coach needs at least one.
    if (next.length === 0) return;
    setField("explanationStyles", next);
  }

  // 2) SAVE the profile to the backend.
  async function handleSave() {
    if (!profile) return;
    setSaveState("saving");
    setSaveError("");
    try {
      const updated = await apiFetch<StudentProfile>("/api/profile", {
        method: "PUT",
        body: {
          name: profile.name,
          age: profile.age,
          gradeLevel: profile.gradeLevel,
          learningLevel: profile.learningLevel,
          explanationStyles: profile.explanationStyles,
        },
      });
      setProfile(updated); // trust the backend's cleaned-up version
      setSaveState("saved");
    } catch (err) {
      setSaveState("error");
      if (err instanceof ApiError && err.issues.length > 0) {
        // Show "field: message" for each validation problem.
        setSaveError(
          err.issues.map((i) => `${i.field}: ${i.message}`).join(" · ")
        );
      } else {
        setSaveError(err instanceof Error ? err.message : "Save failed");
      }
    }
  }

  // ---- RENDER ----

  // Error state: the backend couldn't be reached at all.
  if (loadError) {
    return (
      <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 p-6 text-rose-700 dark:text-rose-300">
        <p className="font-semibold">Couldn't load your profile.</p>
        <p className="mt-1 text-sm">{loadError}</p>
        <p className="mt-2 text-sm">Is the backend running?</p>
      </div>
    );
  }

  // Loading state: waiting for the first GET to finish.
  if (!profile) {
    return (
      <div className="animate-pulse rounded-2xl bg-white/70 dark:bg-slate-800/60 p-8 text-center text-slate-400">
        Loading your profile…
      </div>
    );
  }

  // Loaded: show the form.
  return (
    <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 backdrop-blur shadow-xl ring-1 ring-slate-900/5 dark:ring-white/10 p-6 sm:p-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-xl">
          👤
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Student Profile
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            The AI coach uses this to adapt its explanations to you.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {/* Name */}
        <label className="block">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Name
          </span>
          <input
            type="text"
            value={profile.name}
            onChange={(e) => setField("name", e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Your name"
          />
        </label>

        {/* Age */}
        <label className="block">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Age
          </span>
          <input
            type="number"
            min={5}
            max={25}
            value={profile.age}
            onChange={(e) => setField("age", Number(e.target.value))}
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </label>

        {/* Grade level */}
        <label className="block">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Grade
          </span>
          <input
            type="text"
            value={profile.gradeLevel}
            onChange={(e) => setField("gradeLevel", e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="9th Grade"
          />
        </label>

        {/* Learning level */}
        <label className="block">
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Learning level
          </span>
          <select
            value={profile.learningLevel}
            onChange={(e) =>
              setField(
                "learningLevel",
                e.target.value as StudentProfile["learningLevel"]
              )
            }
            className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {LEARNING_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Explanation styles (multi-select chips) */}
      <div className="mt-6">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
          Preferred explanation styles{" "}
          <span className="text-slate-400">(pick any)</span>
        </span>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {EXPLANATION_STYLES.map((style) => {
            const selected = profile.explanationStyles.includes(style.id);
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => toggleStyle(style.id)}
                aria-pressed={selected}
                className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                  selected
                    ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-900 dark:text-indigo-200 ring-1 ring-indigo-500"
                    : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-400"
                }`}
              >
                <span className="text-base">{style.emoji}</span>{" "}
                <span className="font-semibold">{style.id}</span>
                <div className="mt-0.5 text-[11px] opacity-70">{style.blurb}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Save row */}
      <div className="mt-8 flex items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saveState === "saving"}
          className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-500 disabled:opacity-50 transition"
        >
          {saveState === "saving" ? "Saving…" : "Save profile"}
        </button>

        {saveState === "saved" && (
          <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
            ✅ Saved!
          </span>
        )}
        {saveState === "error" && (
          <span className="text-sm text-rose-600 dark:text-rose-400">
            ❌ {saveError}
          </span>
        )}
      </div>

      <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">
        Last updated: {new Date(profile.updatedAt).toLocaleString()}
      </p>
    </div>
  );
}
