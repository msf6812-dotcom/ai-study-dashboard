/**
 * ============================================================================
 *  google.service.ts — connect to Google Classroom & Gmail (optional).
 * ============================================================================
 *
 *  This lets the student IMPORT their assignments from Google Classroom, and
 *  SCAN their Gmail for assignment-looking emails.
 *
 *  It uses OAuth 2.0 — the standard "Sign in with Google" flow:
 *    1. We send the user to Google to log in and approve.
 *    2. Google sends them back with a code.
 *    3. We swap that code for tokens and save them.
 *    4. We use the tokens to read (read-only!) their Classroom / Gmail.
 *
 *  Everything here is OPTIONAL. If the Google settings in .env are blank, the
 *  connectors are simply "not configured" and the rest of the app is unaffected.
 * ============================================================================
 */

import { google } from "googleapis";
import { prisma } from "../../db.js";

// The permissions we ask Google for — all READ-ONLY.
const SCOPES = [
  "https://www.googleapis.com/auth/classroom.courses.readonly",
  "https://www.googleapis.com/auth/classroom.coursework.me.readonly",
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/userinfo.email",
  "openid",
];

// Do we have the Google settings needed to even try?
export function isConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
      process.env.GOOGLE_CLIENT_SECRET &&
      process.env.GOOGLE_REDIRECT_URI
  );
}

// Build a fresh OAuth2 client from the .env settings.
function makeClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
}

// Step 1: the URL we send the user to, to log in & approve.
export function getAuthUrl(): string {
  return makeClient().generateAuthUrl({
    access_type: "offline", // so we get a refresh token
    prompt: "consent",
    scope: SCOPES,
  });
}

// Step 3: swap the code Google gave us for tokens, and save them.
export async function saveTokensFromCode(code: string): Promise<void> {
  const client = makeClient();
  const { tokens } = await client.getToken(code);
  client.setCredentials(tokens);

  // Find out which Google account this is (their email).
  let email = "";
  try {
    const oauth2 = google.oauth2({ version: "v2", auth: client });
    const info = await oauth2.userinfo.get();
    email = info.data.email ?? "";
  } catch {
    // email is optional — ignore if it fails
  }

  await prisma.googleAuth.upsert({
    where: { id: "me" },
    update: { tokens: JSON.stringify(tokens), email },
    create: { id: "me", tokens: JSON.stringify(tokens), email },
  });
}

// Load the saved tokens and return a ready-to-use client (or null if none).
async function getConnectedClient() {
  const row = await prisma.googleAuth.findUnique({ where: { id: "me" } });
  if (!row || !row.tokens) return null;

  const client = makeClient();
  client.setCredentials(JSON.parse(row.tokens));

  // If Google gives us a refreshed token, save it for next time.
  client.on("tokens", async (tokens) => {
    const current = row.tokens ? JSON.parse(row.tokens) : {};
    const merged = { ...current, ...tokens };
    await prisma.googleAuth.update({
      where: { id: "me" },
      data: { tokens: JSON.stringify(merged) },
    });
  });

  return client;
}

// Status for the frontend.
export async function getStatus() {
  const row = await prisma.googleAuth.findUnique({ where: { id: "me" } });
  return {
    configured: isConfigured(),
    connected: Boolean(row && row.tokens),
    email: row?.email ?? "",
  };
}

// Forget the connection.
export async function disconnect(): Promise<void> {
  await prisma.googleAuth
    .delete({ where: { id: "me" } })
    .catch(() => {}); // ignore if it wasn't there
}

// Map a Classroom work type to one of our assignment types.
function mapType(workType: string | null | undefined): string {
  if (workType === "SHORT_ANSWER_QUESTION" || workType === "MULTIPLE_CHOICE_QUESTION")
    return "Worksheet";
  return "Other";
}

// Turn a Classroom {year, month, day} into an ISO date.
function toIso(due: { year?: number | null; month?: number | null; day?: number | null } | undefined) {
  if (!due?.year || !due?.month || !due?.day) return null;
  return new Date(Date.UTC(due.year, due.month - 1, due.day));
}

/**
 * Import assignments from Google Classroom. Returns how many were imported vs.
 * skipped (already present), and the list of imported titles.
 */
export async function importClassroom() {
  const client = await getConnectedClient();
  if (!client) throw new Error("Not connected to Google.");

  const classroom = google.classroom({ version: "v1", auth: client });

  // 1. Get the student's active courses.
  const coursesRes = await classroom.courses.list({ courseStates: ["ACTIVE"] });
  const courses = coursesRes.data.courses ?? [];

  // Existing titles so we don't import duplicates.
  const existing = await prisma.assignment.findMany({ select: { title: true } });
  const existingTitles = new Set(existing.map((a) => a.title.toLowerCase()));

  const imported: string[] = [];
  let skipped = 0;

  // 2. For each course, get its coursework.
  for (const course of courses) {
    if (!course.id) continue;
    const workRes = await classroom.courses.courseWork.list({
      courseId: course.id,
    });
    const work = workRes.data.courseWork ?? [];

    for (const w of work) {
      const title = w.title ?? "Untitled";
      if (existingTitles.has(title.toLowerCase())) {
        skipped += 1;
        continue;
      }
      await prisma.assignment.create({
        data: {
          title,
          subject: course.name ?? "General",
          teacher: "",
          type: mapType(w.workType),
          instructions: w.description ?? "",
          dueDate: toIso(w.dueDate ?? undefined),
        },
      });
      existingTitles.add(title.toLowerCase());
      imported.push(title);
    }
  }

  return { imported, skipped };
}

/**
 * Scan Gmail for assignment-looking emails. Read-only — returns SUGGESTIONS,
 * it does not create anything (the student decides what to add).
 */
export async function scanGmail() {
  const client = await getConnectedClient();
  if (!client) throw new Error("Not connected to Google.");

  const gmail = google.gmail({ version: "v1", auth: client });

  // Search recent mail that looks like it mentions an assignment.
  const listRes = await gmail.users.messages.list({
    userId: "me",
    q: "(assignment OR homework OR essay OR project OR \"due\") newer_than:60d",
    maxResults: 10,
  });
  const messages = listRes.data.messages ?? [];

  const suggestions: { subject: string; from: string; snippet: string }[] = [];
  for (const m of messages) {
    if (!m.id) continue;
    const msg = await gmail.users.messages.get({
      userId: "me",
      id: m.id,
      format: "metadata",
      metadataHeaders: ["Subject", "From"],
    });
    const headers = msg.data.payload?.headers ?? [];
    const subject = headers.find((h) => h.name === "Subject")?.value ?? "(no subject)";
    const from = headers.find((h) => h.name === "From")?.value ?? "";
    suggestions.push({ subject, from, snippet: msg.data.snippet ?? "" });
  }

  return suggestions;
}
