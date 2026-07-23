/**
 * ============================================================================
 *  FilesTab.tsx — upload files and read their text (Phase 6).
 * ============================================================================
 *
 *  Features:
 *    • Drag-and-drop (or click) to upload a file.
 *    • The backend extracts the text and we show a preview.
 *    • "Use as instructions" copies the text into the assignment so the parser
 *      and Auto-fill can use it.
 *    • Download or delete each file.
 * ============================================================================
 */

import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch, uploadFile, API_BASE, type UploadedFile } from "../lib/api";

// Turn a byte count into a friendly size like "12.4 KB".
function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// A little emoji per file type.
function fileEmoji(name: string): string {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  if (ext === "pdf") return "📕";
  if (["doc", "docx"].includes(ext)) return "📘";
  if (["txt", "md", "csv", "rtf"].includes(ext)) return "📄";
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext)) return "🖼️";
  if (["ppt", "pptx"].includes(ext)) return "📙";
  return "📎";
}

export default function FilesTab({ assignmentId }: { assignmentId: string }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [lastNote, setLastNote] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filesKey = ["files", assignmentId];

  const { data: files, isLoading } = useQuery({
    queryKey: filesKey,
    queryFn: () =>
      apiFetch<UploadedFile[]>(`/api/assignments/${assignmentId}/files`),
  });

  // Upload one file.
  const upload = useMutation({
    mutationFn: (file: File) =>
      uploadFile(`/api/assignments/${assignmentId}/files`, file),
    onSuccess: (result) => {
      setLastNote(result.note || "");
      queryClient.invalidateQueries({ queryKey: filesKey });
    },
  });

  // Delete a file.
  const remove = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/files/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: filesKey }),
  });

  // Copy a file's text into the assignment's Instructions field.
  const useAsInstructions = useMutation({
    mutationFn: (text: string) =>
      apiFetch(`/api/assignments/${assignmentId}`, {
        method: "PATCH",
        body: { instructions: text },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assignment", assignmentId] });
      setLastNote("✅ Copied into the assignment's Instructions (see the Overview tab).");
    },
  });

  // When a file is chosen or dropped, upload it.
  function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setLastNote("");
    upload.mutate(fileList[0]); // upload one at a time (keeps it simple)
  }

  const list = files ?? [];

  return (
    <div>
      {/* Drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
          dragging
            ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10"
            : "border-slate-300 dark:border-slate-700 hover:border-indigo-400"
        }`}
      >
        <div className="text-4xl">{upload.isPending ? "⏳" : "📤"}</div>
        <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">
          {upload.isPending
            ? "Uploading & reading…"
            : "Drag a file here, or click to choose"}
        </p>
        <p className="mt-1 text-xs text-slate-400">
          PDF, Word (.docx), and text files can be read automatically.
        </p>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {/* Notes / errors */}
      {lastNote && (
        <p className="mt-3 rounded-lg bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-300">
          {lastNote}
        </p>
      )}
      {upload.isError && (
        <p className="mt-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-sm text-rose-600 dark:text-rose-300">
          {upload.error instanceof Error ? upload.error.message : "Upload failed"}
        </p>
      )}

      {/* File list */}
      {isLoading ? (
        <div className="mt-4 h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-900/50" />
      ) : list.length === 0 ? (
        <p className="mt-6 text-center text-sm text-slate-400">
          No files uploaded yet.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {list.map((f) => (
            <li
              key={f.id}
              className="rounded-2xl bg-white/80 dark:bg-slate-800/60 p-4 ring-1 ring-slate-900/5 dark:ring-white/10"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">{fileEmoji(f.originalName)}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                    {f.originalName}
                  </div>
                  <div className="text-xs text-slate-400">
                    {formatSize(f.sizeBytes)}
                    {f.hasText ? " · text extracted ✅" : " · no text"}
                  </div>
                </div>
                <a
                  href={`${API_BASE}/api/files/${f.id}/download`}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => remove.mutate(f.id)}
                  className="text-slate-400 hover:text-rose-500"
                  title="Delete file"
                  aria-label="Delete file"
                >
                  🗑️
                </button>
              </div>

              {/* Extracted-text actions */}
              {f.hasText && (
                <div className="mt-3 border-t border-slate-900/5 dark:border-white/10 pt-3">
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(expandedId === f.id ? null : f.id)
                      }
                      className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      {expandedId === f.id ? "Hide text" : "Preview text"}
                    </button>
                    <button
                      type="button"
                      onClick={() => useAsInstructions.mutate(f.extractedText)}
                      disabled={useAsInstructions.isPending}
                      className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline disabled:opacity-50"
                    >
                      ➡ Use as instructions
                    </button>
                  </div>
                  {expandedId === f.id && (
                    <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 dark:bg-slate-900/50 p-3 text-xs text-slate-700 dark:text-slate-300">
                      {f.extractedText}
                    </pre>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
