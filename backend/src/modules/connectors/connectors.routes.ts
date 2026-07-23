/**
 * ============================================================================
 *  Connectors module — Google Classroom & Gmail import endpoints.
 * ============================================================================
 *
 *    GET  /api/connectors/status              → is Google set up / connected?
 *    GET  /api/connectors/google/auth         → start the Google login
 *    GET  /api/connectors/google/callback     → Google sends the user back here
 *    POST /api/connectors/google/disconnect   → forget the connection
 *    POST /api/connectors/classroom/import    → import from Google Classroom
 *    GET  /api/connectors/gmail/scan          → suggest assignment emails
 * ============================================================================
 */

import { Router } from "express";
import * as g from "./google.service.js";

export const connectorsRouter = Router();

const FRONTEND = () => process.env.FRONTEND_URL ?? "http://localhost:5173";

// Is Google configured / connected?
connectorsRouter.get("/status", async (_req, res) => {
  try {
    res.json(await g.getStatus());
  } catch (err) {
    console.error("connectors status failed:", err);
    res.status(500).json({ error: "Could not check status" });
  }
});

// Start the "Sign in with Google" flow.
connectorsRouter.get("/google/auth", (_req, res) => {
  if (!g.isConfigured()) {
    return res.status(400).json({ error: "Google is not configured yet." });
  }
  res.redirect(g.getAuthUrl());
});

// Google redirects the user back here after they approve.
connectorsRouter.get("/google/callback", async (req, res) => {
  const code = req.query.code as string | undefined;
  if (!code) {
    return res.redirect(`${FRONTEND()}/import?error=missing_code`);
  }
  try {
    await g.saveTokensFromCode(code);
    res.redirect(`${FRONTEND()}/import?connected=1`);
  } catch (err) {
    console.error("google callback failed:", err);
    res.redirect(`${FRONTEND()}/import?error=auth_failed`);
  }
});

// Disconnect.
connectorsRouter.post("/google/disconnect", async (_req, res) => {
  await g.disconnect();
  res.json({ ok: true });
});

// Import assignments from Google Classroom.
connectorsRouter.post("/classroom/import", async (_req, res) => {
  try {
    const result = await g.importClassroom();
    res.json(result);
  } catch (err) {
    console.error("classroom import failed:", err);
    res.status(500).json({
      error: err instanceof Error ? err.message : "Import failed",
    });
  }
});

// Scan Gmail for assignment-looking emails (suggestions only).
connectorsRouter.get("/gmail/scan", async (_req, res) => {
  try {
    const suggestions = await g.scanGmail();
    res.json({ suggestions });
  } catch (err) {
    console.error("gmail scan failed:", err);
    res.status(500).json({
      error: err instanceof Error ? err.message : "Scan failed",
    });
  }
});
