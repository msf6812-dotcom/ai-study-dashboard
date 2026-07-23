/**
 * ============================================================================
 *  App.tsx — the application shell (updated in Phase 2).
 * ============================================================================
 *
 *  This is the frame that surrounds every page:
 *    • a header with the logo, navigation links, a dark-mode toggle,
 *      and a live backend-status dot
 *    • the current page below it (chosen by the URL, via React Router)
 *
 *  Pages:
 *    "/"        → DashboardPage  (your assignments)
 *    "/profile" → ProfilePage    (your student profile)
 * ============================================================================
 */

import { useEffect, useState } from "react";
import { NavLink, Route, Routes, Navigate } from "react-router-dom";
import NotificationBell from "./components/NotificationBell";
import { API_BASE } from "./lib/api";
import DashboardPage from "./pages/DashboardPage";
import ProfilePage from "./pages/ProfilePage";
import AiPlaygroundPage from "./pages/AiPlaygroundPage";
import ParserPage from "./pages/ParserPage";
import AssignmentWorkspacePage from "./pages/AssignmentWorkspacePage";
import WritingProfilePage from "./pages/WritingProfilePage";
import AnalyticsPage from "./pages/AnalyticsPage";
import ImportPage from "./pages/ImportPage";

type ConnectionState = "checking" | "connected" | "error";

export default function App() {
  const [connection, setConnection] = useState<ConnectionState>("checking");

  // ---- Dark mode ----
  // Start from what the user chose last time (saved in the browser), or fall
  // back to their system preference.
  const [dark, setDark] = useState<boolean>(() => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  // Whenever "dark" changes, add/remove the .dark class on the <html> tag and
  // remember the choice for next time.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  // Live backend health check → powers the little status dot.
  useEffect(() => {
    fetch(API_BASE + "/api/health")
      .then((r) => setConnection(r.ok ? "connected" : "error"))
      .catch(() => setConnection("error"));
  }, []);

  const dot = {
    checking: { color: "bg-amber-400", label: "Checking…" },
    connected: { color: "bg-emerald-500", label: "Connected" },
    error: { color: "bg-rose-500", label: "Offline" },
  }[connection];

  // Styling for nav links: highlighted when it's the current page.
  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition ${
      isActive
        ? "bg-indigo-600 text-white"
        : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
    }`;

  return (
    <div className="min-h-full bg-gradient-to-br from-slate-50 to-slate-200 dark:from-slate-950 dark:to-slate-900 text-slate-900 dark:text-slate-100">
      {/* ---------- Header ---------- */}
      <header className="safe-top sticky top-0 z-20 border-b border-slate-900/5 dark:border-white/10 bg-white/70 dark:bg-slate-900/70 backdrop-blur">
        <div className="safe-x mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          {/* Logo + name */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-lg shadow">
              🎓
            </div>
            <h1 className="hidden text-sm font-bold sm:block">
              AI Study Dashboard
            </h1>
          </div>

          {/* Navigation */}
          <nav className="flex items-center gap-1 overflow-x-auto">
            <NavLink to="/" end className={navClass}>
              Dashboard
            </NavLink>
            <NavLink to="/parser" className={navClass}>
              Parser
            </NavLink>
            <NavLink to="/ai" className={navClass}>
              AI
            </NavLink>
            <NavLink to="/writing" className={navClass}>
              Writing
            </NavLink>
            <NavLink to="/analytics" className={navClass}>
              Analytics
            </NavLink>
            <NavLink to="/import" className={navClass}>
              Import
            </NavLink>
            <NavLink to="/profile" className={navClass}>
              Profile
            </NavLink>
          </nav>

          {/* Right side: status dot + theme toggle */}
          <div className="flex items-center gap-3">
            <div
              className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400"
              title={`Backend: ${dot.label}`}
            >
              <span className={`h-2 w-2 rounded-full ${dot.color}`} />
              <span className="hidden sm:inline">{dot.label}</span>
            </div>
            <NotificationBell />
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="rounded-lg border border-slate-300 dark:border-slate-600 px-2 py-1.5 text-sm hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition"
              title="Toggle light / dark mode"
              aria-label="Toggle dark mode"
            >
              {dark ? "☀️" : "🌙"}
            </button>
          </div>
        </div>
      </header>

      {/* ---------- Page content (chosen by the URL) ---------- */}
      <main className="safe-x safe-bottom mx-auto max-w-5xl px-4 py-8">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/assignment/:id" element={<AssignmentWorkspacePage />} />
          <Route path="/parser" element={<ParserPage />} />
          <Route path="/ai" element={<AiPlaygroundPage />} />
          <Route path="/writing" element={<WritingProfilePage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/import" element={<ImportPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          {/* Any unknown URL sends you back to the dashboard. */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
