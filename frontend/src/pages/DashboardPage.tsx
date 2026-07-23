/**
 * ============================================================================
 *  DashboardPage.tsx — your home screen: all assignments as cards.
 * ============================================================================
 *  Responsibilities:
 *    • Load assignments from the backend (React Query).
 *    • "New Assignment" button → opens the popup form.
 *    • Search box, sort dropdown, and status filter.
 *    • Change a card's status or delete it.
 *    • Friendly empty state when there's nothing yet.
 * ============================================================================
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, STATUSES, type Assignment } from "../lib/api";
import { dueUrgency } from "../lib/dates";
import AssignmentCard from "../components/AssignmentCard";
import NewAssignmentModal from "../components/NewAssignmentModal";

// How "urgent" each level is, as a number we can sort by (lower = sooner).
const URGENCY_RANK: Record<string, number> = {
  overdue: 0,
  due24: 1,
  due48: 2,
  normal: 3,
  none: 4,
};

type SortKey = "priority" | "due" | "subject";

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate(); // lets us jump to an assignment's workspace
  const searchRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcuts: "n" = new assignment, "/" = focus search, Esc = close.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement;
      const typing = el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT";
      if (e.key === "Escape") setShowModal(false);
      if (typing) return; // don't hijack keys while typing
      if (e.key === "n") {
        e.preventDefault();
        setShowModal(true);
      } else if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // UI state
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("priority");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  // 1) LOAD assignments. React Query handles loading/error/caching for us.
  const {
    data: assignments,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["assignments"],
    queryFn: () => apiFetch<Assignment[]>("/api/assignments"),
  });

  // 2) Mutations for changing status and deleting.
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiFetch(`/api/assignments/${id}`, { method: "PATCH", body: { status } }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["assignments"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/assignments/${id}`, { method: "DELETE" }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["assignments"] }),
  });

  // 3) Filter + sort the list. useMemo = only recompute when inputs change.
  const visible = useMemo(() => {
    let list = assignments ?? [];

    // Search across title, subject, and teacher.
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.subject.toLowerCase().includes(q) ||
          a.teacher.toLowerCase().includes(q)
      );
    }

    // Filter by status.
    if (statusFilter !== "All") {
      list = list.filter((a) => a.status === statusFilter);
    }

    // Sort (we copy the array first so we don't mutate React Query's cache).
    const sorted = [...list];
    if (sortKey === "subject") {
      sorted.sort((a, b) => a.subject.localeCompare(b.subject));
    } else if (sortKey === "due") {
      sorted.sort((a, b) => dueValue(a) - dueValue(b));
    } else {
      // priority: most urgent first, then by soonest due date.
      sorted.sort((a, b) => {
        const ua = URGENCY_RANK[dueUrgency(a.dueDate)];
        const ub = URGENCY_RANK[dueUrgency(b.dueDate)];
        if (ua !== ub) return ua - ub;
        return dueValue(a) - dueValue(b);
      });
    }
    return sorted;
  }, [assignments, search, statusFilter, sortKey]);

  // A "due soon" counter for the little summary line (due within 48h, not done).
  const dueSoonCount = (assignments ?? []).filter((a) => {
    const u = dueUrgency(a.dueDate);
    return (u === "overdue" || u === "due24" || u === "due48") &&
      a.status !== "Completed";
  }).length;

  return (
    <div>
      {/* ---------- Top bar: title + New Assignment button ---------- */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Your Assignments
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {assignments ? `${assignments.length} total` : "…"}
            {dueSoonCount > 0 && (
              <span className="ml-2 text-orange-600 dark:text-orange-400 font-medium">
                · {dueSoonCount} due soon
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="w-full sm:w-auto rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 active:scale-95 transition"
        >
          + New Assignment
        </button>
      </div>

      {/* ---------- Controls: search + sort + filter ---------- */}
      <div className="mt-5 flex flex-wrap gap-3">
        <input
          ref={searchRef}
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="🔍 Search title, subject, teacher…  (press /)"
          className="flex-1 min-w-[200px] rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <select
          value={sortKey}
          onChange={(e) => setSortKey(e.target.value as SortKey)}
          className="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          title="Sort by"
        >
          <option value="priority">Sort: Priority</option>
          <option value="due">Sort: Due date</option>
          <option value="subject">Sort: Subject</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          title="Filter by status"
        >
          <option value="All">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* ---------- The list area ---------- */}
      <div className="mt-6">
        {isLoading && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-2xl bg-white/60 dark:bg-slate-800/50"
              />
            ))}
          </div>
        )}

        {isError && (
          <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/40 p-6 text-rose-700 dark:text-rose-300">
            Couldn't load your assignments. Is the backend running?
          </div>
        )}

        {/* Empty state: no assignments at all yet. */}
        {!isLoading && !isError && (assignments?.length ?? 0) === 0 && (
          <div className="rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-12 text-center">
            <div className="text-5xl">📚</div>
            <h3 className="mt-3 text-lg font-semibold text-slate-800 dark:text-slate-100">
              No assignments yet
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Click “New Assignment” to add your first one.
            </p>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 transition"
            >
              + New Assignment
            </button>
          </div>
        )}

        {/* Empty AFTER filtering (there are assignments, just none match). */}
        {!isLoading &&
          !isError &&
          (assignments?.length ?? 0) > 0 &&
          visible.length === 0 && (
            <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No assignments match your search / filter.
            </p>
          )}

        {/* The grid of cards — they fade/slide in one-by-one (a "stagger"). */}
        {visible.length > 0 && (
          <motion.div
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.05 } } }}
          >
            {visible.map((a) => (
              <motion.div
                key={a.id}
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  show: { opacity: 1, y: 0 },
                }}
              >
                <AssignmentCard
                  assignment={a}
                  onOpen={(id) => navigate(`/assignment/${id}`)}
                  onStatusChange={(id, status) =>
                    statusMutation.mutate({ id, status })
                  }
                  onDelete={(id) => {
                    if (confirm("Delete this assignment?")) {
                      deleteMutation.mutate(id);
                    }
                  }}
                />
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>

      {/* The popup form (only rendered when open). */}
      {showModal && <NewAssignmentModal onClose={() => setShowModal(false)} />}
    </div>
  );
}

/**
 * Turn a due date into a sortable number.
 * Assignments with NO due date get a huge number so they sort to the bottom.
 */
function dueValue(a: Assignment): number {
  return a.dueDate ? new Date(a.dueDate).getTime() : Number.MAX_SAFE_INTEGER;
}
