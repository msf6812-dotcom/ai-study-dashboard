/**
 * ============================================================================
 *  AnalyticsPage.tsx — charts about your assignments (Phase 10).
 * ============================================================================
 *
 *  Uses Recharts (a real charting library) to show:
 *    • stat tiles (totals, average grade, hours)
 *    • predicted vs. actual grades
 *    • estimated time per subject
 *    • hardest subjects
 *    • a weekly trend of assignments added vs. completed
 *
 *  Colors come from a colorblind-safe palette and adapt to light/dark mode.
 * ============================================================================
 */

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { apiFetch, type Analytics } from "../lib/api";

// Watch whether the app is in dark mode (so charts recolor when you toggle).
function useIsDark(): boolean {
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains("dark")
  );
  useEffect(() => {
    const obs = new MutationObserver(() =>
      setDark(document.documentElement.classList.contains("dark"))
    );
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => obs.disconnect();
  }, []);
  return dark;
}

export default function AnalyticsPage() {
  const dark = useIsDark();

  // Validated, colorblind-safe palette (blue + orange + aqua), per theme.
  const c = dark
    ? { blue: "#3987e5", orange: "#d95926", aqua: "#199e70", grid: "#334155", axis: "#94a3b8" }
    : { blue: "#2a78d6", orange: "#eb6834", aqua: "#1baf7a", grid: "#e2e8f0", axis: "#64748b" };

  const { data, isLoading } = useQuery({
    queryKey: ["analytics"],
    queryFn: () => apiFetch<Analytics>("/api/analytics"),
  });

  if (isLoading || !data) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white/60 dark:bg-slate-800/50" />;
  }

  const s = data.summary;

  // Shared axis styling (recessive, per the data-viz rules).
  const axisProps = {
    stroke: c.axis,
    tick: { fill: c.axis, fontSize: 12 },
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-xl">
          📊
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Analytics
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            How your studying is going.
          </p>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Assignments" value={s.total} />
        <Stat label="Completed" value={s.completed} />
        <Stat label="Graded" value={s.gradedCount} />
        <Stat label="Avg grade" value={s.averageGrade || "—"} />
        <Stat label="Avg predicted" value={s.averagePredicted || "—"} />
        <Stat label="Planned hours" value={s.totalHours} />
      </div>

      {/* Grades: predicted vs actual */}
      <ChartCard title="🎓 Predicted vs. actual grades">
        {data.grades.length === 0 ? (
          <Empty>Review a draft (for a prediction) or enter an actual grade.</Empty>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.grades} margin={{ top: 8, right: 8, bottom: 8, left: -16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
              <XAxis dataKey="title" {...axisProps} />
              <YAxis domain={[0, 100]} {...axisProps} />
              <Tooltip
                contentStyle={{
                  background: dark ? "#1e293b" : "#fff",
                  border: `1px solid ${c.grid}`,
                  borderRadius: 12,
                  color: dark ? "#e2e8f0" : "#0f172a",
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="predicted" name="Predicted" fill={c.blue} radius={[4, 4, 0, 0]} />
              <Bar dataKey="actual" name="Actual" fill={c.orange} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Time per subject */}
        <ChartCard title="⏱️ Planned time per subject">
          {data.timeBySubject.length === 0 ? (
            <Empty>Add time estimates to your assignments.</Empty>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={data.timeBySubject}
                layout="vertical"
                margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} horizontal={false} />
                <XAxis type="number" {...axisProps} />
                <YAxis type="category" dataKey="subject" width={80} {...axisProps} />
                <Tooltip
                  formatter={(v) => [`${Number(v)} min`, "Time"]}
                  contentStyle={{
                    background: dark ? "#1e293b" : "#fff",
                    border: `1px solid ${c.grid}`,
                    borderRadius: 12,
                    color: dark ? "#e2e8f0" : "#0f172a",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="minutes" name="Minutes" fill={c.blue} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Hardest subjects */}
        <ChartCard title="💪 Hardest subjects (1=Easy, 3=Hard)">
          {data.difficultyBySubject.length === 0 ? (
            <Empty>Add some assignments to see this.</Empty>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart
                data={data.difficultyBySubject}
                margin={{ top: 8, right: 8, bottom: 8, left: -16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
                <XAxis dataKey="subject" {...axisProps} />
                <YAxis domain={[0, 3]} ticks={[1, 2, 3]} {...axisProps} />
                <Tooltip
                  contentStyle={{
                    background: dark ? "#1e293b" : "#fff",
                    border: `1px solid ${c.grid}`,
                    borderRadius: 12,
                    color: dark ? "#e2e8f0" : "#0f172a",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="difficulty" name="Difficulty" fill={c.orange} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Weekly trend */}
      <ChartCard title="📈 Weekly trend">
        {data.trend.length === 0 ? (
          <Empty>Your weekly activity will show up here.</Empty>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={data.trend} margin={{ top: 8, right: 8, bottom: 8, left: -16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={c.grid} vertical={false} />
              <XAxis dataKey="label" {...axisProps} />
              <YAxis allowDecimals={false} {...axisProps} />
              <Tooltip
                contentStyle={{
                  background: dark ? "#1e293b" : "#fff",
                  border: `1px solid ${c.grid}`,
                  borderRadius: 12,
                  color: dark ? "#e2e8f0" : "#0f172a",
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="added" name="Added" stroke={c.blue} strokeWidth={2} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="completed" name="Completed" stroke={c.aqua} strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </ChartCard>
    </div>
  );
}

// ---- Small helpers ----

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-4 text-center ring-1 ring-slate-900/5 dark:ring-white/10">
      <div className="text-2xl font-extrabold text-slate-800 dark:text-white">
        {value}
      </div>
      <div className="mt-0.5 text-[11px] uppercase tracking-wide text-slate-400">
        {label}
      </div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4 rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
      <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-200">
        {title}
      </h3>
      {children}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-40 items-center justify-center text-center text-sm text-slate-400">
      {children}
    </div>
  );
}
