/**
 * ============================================================================
 *  Files module — upload files, extract their text, list & delete them.
 * ============================================================================
 *
 *    POST   /api/assignments/:id/files   → upload a file (multipart form-data)
 *    GET    /api/assignments/:id/files   → list an assignment's files
 *    GET    /api/files/:id/download      → download the original file
 *    DELETE /api/files/:id               → delete a file (record + from disk)
 *
 *  "multer" is the library that handles the actual file transfer from the
 *  browser. It saves the raw file to a folder on disk; we then read it back,
 *  extract the text, and store a record in the database.
 * ============================================================================
 */

import { Router } from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { randomUUID } from "crypto";
import { prisma } from "../../db.js";
import { extractText } from "./extract.service.js";

// Work out where to store uploads: <project>/backend/uploads
const here = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.join(here, "../../../uploads");
// Make sure the folder exists before multer tries to use it.
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Configure multer: save to UPLOAD_DIR with a safe, unique filename.
const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname);
      cb(null, `${randomUUID()}${ext}`); // e.g. "a1b2…c3.pdf"
    },
  }),
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB max
});

export const filesRouter = Router();

// Shape a File row into JSON for the frontend (don't leak the disk path).
function toApiShape(row: {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  extractedText: string;
  createdAt: Date;
}) {
  return {
    id: row.id,
    originalName: row.originalName,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    extractedText: row.extractedText,
    hasText: row.extractedText.trim().length > 0,
    createdAt: row.createdAt.toISOString(),
  };
}

// ---------------------------------------------------------------------------
//  POST /api/assignments/:id/files — upload one file.
// ---------------------------------------------------------------------------
filesRouter.post(
  "/assignments/:id/files",
  upload.single("file"), // "file" is the form field name the frontend sends
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No file was uploaded" });
    }
    try {
      // Make sure the assignment exists.
      const assignment = await prisma.assignment.findUnique({
        where: { id: req.params.id },
      });
      if (!assignment) {
        fs.unlinkSync(req.file.path); // clean up the orphaned file
        return res.status(404).json({ error: "Assignment not found" });
      }

      // Read the saved file back and extract its text.
      const buffer = fs.readFileSync(req.file.path);
      const { text, note } = await extractText(buffer, req.file.originalname);

      // Save the record.
      const saved = await prisma.file.create({
        data: {
          assignmentId: assignment.id,
          originalName: req.file.originalname,
          storedName: req.file.filename,
          mimeType: req.file.mimetype,
          sizeBytes: req.file.size,
          extractedText: text,
        },
      });

      res.status(201).json({ file: toApiShape(saved), note });
    } catch (err) {
      console.error("Upload failed:", err);
      res.status(500).json({ error: "Upload failed" });
    }
  }
);

// ---------------------------------------------------------------------------
//  GET /api/assignments/:id/files — list.
// ---------------------------------------------------------------------------
filesRouter.get("/assignments/:id/files", async (req, res) => {
  try {
    const files = await prisma.file.findMany({
      where: { assignmentId: req.params.id },
      orderBy: { createdAt: "desc" },
    });
    res.json(files.map(toApiShape));
  } catch (err) {
    console.error("List files failed:", err);
    res.status(500).json({ error: "Could not load files" });
  }
});

// ---------------------------------------------------------------------------
//  GET /api/files/:id/download — send the original file back.
// ---------------------------------------------------------------------------
filesRouter.get("/files/:id/download", async (req, res) => {
  try {
    const file = await prisma.file.findUnique({ where: { id: req.params.id } });
    if (!file) return res.status(404).json({ error: "File not found" });
    const diskPath = path.join(UPLOAD_DIR, file.storedName);
    res.download(diskPath, file.originalName);
  } catch (err) {
    console.error("Download failed:", err);
    res.status(500).json({ error: "Download failed" });
  }
});

// ---------------------------------------------------------------------------
//  DELETE /api/files/:id — remove the record and the file on disk.
// ---------------------------------------------------------------------------
filesRouter.delete("/files/:id", async (req, res) => {
  try {
    const file = await prisma.file.findUnique({ where: { id: req.params.id } });
    if (!file) return res.status(404).json({ error: "File not found" });

    // Delete the file from disk (ignore if it's already gone).
    const diskPath = path.join(UPLOAD_DIR, file.storedName);
    fs.rm(diskPath, { force: true }, () => {});

    await prisma.file.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    console.error("Delete file failed:", err);
    res.status(500).json({ error: "Could not delete file" });
  }
});
