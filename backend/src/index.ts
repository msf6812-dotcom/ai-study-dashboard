/**
 * ============================================================================
 *  AI Assignment Dashboard — Backend Server (entry point)
 * ============================================================================
 *
 *  WHAT IS THIS FILE?
 *  This is the "front door" of our backend. When we run `npm run dev`, this is
 *  the file that starts. It creates a small web server using a library called
 *  Express, and it defines "routes" (web addresses the frontend can talk to).
 *
 *  BIG PICTURE:
 *    Frontend (your browser)  ⇄  THIS SERVER  ⇄  (later) Database + AI
 *
 *  For Phase 0 we only build ONE route: GET /api/health
 *  Its only job is to answer "Yes, I'm alive!" so the frontend can prove the
 *  two halves of the app are connected.
 * ============================================================================
 */

// 1) IMPORTS — bring in the tools (libraries) we need.
import express from "express"; // The web-server framework.
import cors from "cors";       // Lets the frontend (a different port) talk to us safely.
import dotenv from "dotenv";   // Reads secret settings from a ".env" file.
import { profileRouter } from "./modules/profile/profile.routes.js"; // Student Profile module.
import { assignmentRouter } from "./modules/assignment/assignment.routes.js"; // Assignments module.
import { aiRouter } from "./modules/ai/ai.routes.js"; // AI Service Layer module.
import { parserRouter } from "./modules/parser/parser.routes.js"; // NLP parser module.
import { checklistRouter } from "./modules/checklist/checklist.routes.js"; // Checklist module.
import { filesRouter } from "./modules/files/files.routes.js"; // File upload module.
import { coachRouter } from "./modules/coach/coach.routes.js"; // AI Study Coach module.
import { reviewRouter } from "./modules/review/review.routes.js"; // Draft Review module.
import { revisionRouter } from "./modules/revision/revision.routes.js"; // Revision Coach module.
import { writingRouter } from "./modules/writingProfile/writing.routes.js"; // Writing Profile module.
import { analyticsRouter } from "./modules/analytics/analytics.routes.js"; // Analytics module.
import { notificationsRouter } from "./modules/notifications/notifications.routes.js"; // Notifications module.
import { connectorsRouter } from "./modules/connectors/connectors.routes.js"; // Google connectors.
import { startScheduler } from "./modules/notifications/notifications.service.js"; // reminder cron job.

// 2) Load settings from the ".env" file into process.env (e.g. our PORT).
dotenv.config();

// 3) Create the Express application. Think of `app` as our server object.
const app = express();

// 4) MIDDLEWARE — small helpers that run on every incoming request.
//    CORS: in development we allow everything; when deployed, we only allow
//    the real frontend URL (set via FRONTEND_URL) — a standard safety practice.
const allowedOrigin = process.env.FRONTEND_URL;
app.use(
  cors(
    allowedOrigin && !allowedOrigin.includes("localhost")
      ? { origin: allowedOrigin }
      : {}
  )
);
app.use(express.json());  // Automatically understand JSON sent in requests.

// 5) Pick which port (door number) the server listens on.
//    We read it from .env, but fall back to 4000 if it's missing.
const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

// 6) OUR FIRST ROUTE: a "health check".
//    A health check is a tiny endpoint that just confirms the server is running.
//    Real companies use these so monitoring tools can ask "are you okay?".
//    URL:    GET http://localhost:4000/api/health
//    Answer: { "status": "ok", "service": "...", "time": "..." }
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "ai-study-dashboard-backend",
    time: new Date().toISOString(), // The exact moment we answered.
  });
});

// 7) MODULES — each feature gets its own router, mounted under its own path.
//    This keeps the code modular: the profile code lives entirely in
//    src/modules/profile/, and this line is the only place it touches index.ts.
app.use("/api/profile", profileRouter);
app.use("/api/assignments", assignmentRouter);
app.use("/api/ai", aiRouter);
app.use("/api/parser", parserRouter);
// Checklist routes live under /api (they include their own /assignments/... and
// /checklist/... paths), mounted after the assignment routes.
app.use("/api", checklistRouter);
app.use("/api", filesRouter);
app.use("/api", coachRouter);
app.use("/api", reviewRouter);
app.use("/api", revisionRouter);
app.use("/api/writing", writingRouter);
app.use("/api/analytics", analyticsRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/connectors", connectorsRouter);

// 8) A friendly message if someone visits the root URL in a browser.
app.get("/", (_req, res) => {
  res.send("AI Study Dashboard backend is running. Try /api/health");
});

// 9) START THE SERVER — begin listening for requests.
app.listen(PORT, () => {
  console.log(`✅ Backend running at http://localhost:${PORT}`);
  console.log(`   Health check:   http://localhost:${PORT}/api/health`);
  // Start the background reminder scheduler.
  startScheduler();
});
