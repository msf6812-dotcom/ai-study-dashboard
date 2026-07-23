/**
 * ============================================================================
 *  NotificationBell.tsx — the 🔔 in the header with reminders (Phase 11).
 * ============================================================================
 *
 *  Shows a bell with an unread-count badge. Click it to open a panel of your
 *  reminders. It re-checks for new ones every 20 seconds (polling).
 * ============================================================================
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, type AppNotification } from "../lib/api";

type NotificationsResponse = {
  unreadCount: number;
  items: AppNotification[];
};

// "2h ago" style time.
function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => apiFetch<NotificationsResponse>("/api/notifications"),
    refetchInterval: 20_000, // re-check every 20 seconds
  });

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["notifications"] });

  const markRead = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/notifications/${id}/read`, { method: "POST" }),
    onSuccess: refresh,
  });
  const markAll = useMutation({
    mutationFn: () =>
      apiFetch("/api/notifications/read-all", { method: "POST" }),
    onSuccess: refresh,
  });

  const unread = data?.unreadCount ?? 0;
  const items = data?.items ?? [];

  return (
    <div className="relative">
      {/* Bell button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-lg border border-slate-300 dark:border-slate-600 px-2 py-1.5 text-sm hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition"
        title="Notifications"
        aria-label={`Notifications${unread ? ` (${unread} unread)` : ""}`}
      >
        🔔
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {open && (
        <>
          {/* click-away backdrop */}
          <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-40 mt-2 w-80 max-w-[85vw] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-900/5 dark:border-white/10 px-4 py-2.5">
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Reminders
              </span>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={() => markAll.mutate()}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Mark all read
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto">
              {items.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-slate-400">
                  🎉 No reminders right now.
                </p>
              ) : (
                <ul>
                  {items.map((n) => (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => {
                          if (!n.read) markRead.mutate(n.id);
                          if (n.assignmentId) {
                            navigate(`/assignment/${n.assignmentId}`);
                            setOpen(false);
                          }
                        }}
                        className={`flex w-full items-start gap-2 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-700/40 ${
                          n.read ? "opacity-60" : ""
                        }`}
                      >
                        {/* unread dot */}
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            n.read ? "bg-transparent" : "bg-rose-500"
                          }`}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {n.title}
                          </span>
                          <span className="block text-xs text-slate-500 dark:text-slate-400">
                            {n.message}
                          </span>
                          <span className="mt-0.5 block text-[11px] text-slate-400">
                            {timeAgo(n.createdAt)}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
