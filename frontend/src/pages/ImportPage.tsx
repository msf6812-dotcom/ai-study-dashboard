/**
 * ============================================================================
 *  ImportPage.tsx — connect Google & import assignments (Phase 13).
 * ============================================================================
 *
 *  Three states:
 *    1. Not set up  → the Google keys haven't been added to the backend yet.
 *    2. Set up, not connected → show a "Connect Google" button.
 *    3. Connected → import from Classroom, or scan Gmail for assignment emails.
 * ============================================================================
 */

import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, API_BASE, type ConnectorStatus } from "../lib/api";

type ImportResult = { imported: string[]; skipped: number };
type GmailResult = { suggestions: { subject: string; from: string; snippet: string }[] };

export default function ImportPage() {
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [banner, setBanner] = useState("");

  const { data: status, isLoading } = useQuery({
    queryKey: ["connector-status"],
    queryFn: () => apiFetch<ConnectorStatus>("/api/connectors/status"),
  });

  // Show a message if we just came back from Google.
  useEffect(() => {
    if (params.get("connected")) {
      setBanner("✅ Connected to Google!");
      queryClient.invalidateQueries({ queryKey: ["connector-status"] });
      params.delete("connected");
      setParams(params, { replace: true });
    } else if (params.get("error")) {
      setBanner("❌ Google connection failed. Please try again.");
      params.delete("error");
      setParams(params, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const importClassroom = useMutation({
    mutationFn: () =>
      apiFetch<ImportResult>("/api/connectors/classroom/import", { method: "POST" }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["assignments"] }),
  });

  const scanGmail = useMutation({
    mutationFn: () => apiFetch<GmailResult>("/api/connectors/gmail/scan"),
  });

  const disconnect = useMutation({
    mutationFn: () =>
      apiFetch("/api/connectors/google/disconnect", { method: "POST" }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["connector-status"] }),
  });

  return (
    <div className="mx-auto max-w-2xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-xl">
          🔌
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Import from Google
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Bring in assignments from Google Classroom &amp; Gmail.
          </p>
        </div>
      </div>

      {banner && (
        <p className="mt-4 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 px-3 py-2 text-sm text-indigo-800 dark:text-indigo-200">
          {banner}
        </p>
      )}

      {isLoading ? (
        <div className="mt-5 h-40 animate-pulse rounded-2xl bg-white/60 dark:bg-slate-800/50" />
      ) : !status?.configured ? (
        /* STATE 1: not set up yet */
        <div className="mt-5 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
          <div className="text-4xl">🔧</div>
          <h3 className="mt-2 font-semibold text-slate-800 dark:text-slate-100">
            Google connectors aren't set up yet
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
            To turn these on, a Google Cloud project and login keys need to be
            added to <code className="rounded bg-slate-100 dark:bg-slate-700 px-1">backend/.env</code>.
            Follow the setup guide, then refresh this page.
          </p>
        </div>
      ) : !status.connected ? (
        /* STATE 2: set up, not connected */
        <div className="mt-5 rounded-2xl bg-white/80 dark:bg-slate-800/60 p-6 text-center ring-1 ring-slate-900/5 dark:ring-white/10">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Connect your Google account to import your assignments. We only ask
            for <strong>read-only</strong> access. 🔒
          </p>
          <a
            href={`${API_BASE}/api/connectors/google/auth`}
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-500 transition"
          >
            Connect Google
          </a>
        </div>
      ) : (
        /* STATE 3: connected */
        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 p-4 ring-1 ring-emerald-200 dark:ring-emerald-500/20">
            <span className="text-sm text-emerald-900 dark:text-emerald-200">
              ✅ Connected{status.email ? ` as ${status.email}` : ""}
            </span>
            <button
              type="button"
              onClick={() => disconnect.mutate()}
              className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline"
            >
              Disconnect
            </button>
          </div>

          {/* Classroom import */}
          <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              📚 Google Classroom
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Import your coursework as assignments (duplicates are skipped).
            </p>
            <button
              type="button"
              onClick={() => importClassroom.mutate()}
              disabled={importClassroom.isPending}
              className="mt-3 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition"
            >
              {importClassroom.isPending ? "Importing…" : "Import from Classroom"}
            </button>
            {importClassroom.data && (
              <p className="mt-3 text-sm text-emerald-600 dark:text-emerald-400">
                Imported {importClassroom.data.imported.length}, skipped{" "}
                {importClassroom.data.skipped} duplicate(s).
              </p>
            )}
            {importClassroom.isError && (
              <p className="mt-3 text-sm text-rose-600 dark:text-rose-400">
                {importClassroom.error instanceof Error
                  ? importClassroom.error.message
                  : "Import failed"}
              </p>
            )}
          </div>

          {/* Gmail scan */}
          <div className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-5 ring-1 ring-slate-900/5 dark:ring-white/10">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              📧 Gmail
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Find recent emails that mention assignments (suggestions only).
            </p>
            <button
              type="button"
              onClick={() => scanGmail.mutate()}
              disabled={scanGmail.isPending}
              className="mt-3 rounded-xl bg-slate-800 dark:bg-slate-600 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 transition"
            >
              {scanGmail.isPending ? "Scanning…" : "Scan Gmail"}
            </button>
            {scanGmail.data && (
              <ul className="mt-3 space-y-2">
                {scanGmail.data.suggestions.length === 0 ? (
                  <li className="text-sm text-slate-400">No assignment emails found.</li>
                ) : (
                  scanGmail.data.suggestions.map((s, i) => (
                    <li key={i} className="rounded-lg bg-slate-50 dark:bg-slate-900/50 p-2 text-sm">
                      <div className="font-medium text-slate-800 dark:text-slate-100">
                        {s.subject}
                      </div>
                      <div className="text-xs text-slate-400">{s.from}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{s.snippet}</div>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
