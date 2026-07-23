/**
 * ============================================================================
 *  notifications.service.ts — create due-date reminders on a schedule.
 * ============================================================================
 *
 *  A background job (using node-cron) runs regularly and checks every
 *  assignment's due date. When an assignment enters a "reminder window", it
 *  creates an in-app notification — but only ONCE per window, so you don't get
 *  spammed.
 *
 *  Reminder windows (for assignments that aren't Completed):
 *    • due in ≤ 72h → "coming up" reminder
 *    • due in ≤ 24h → "due tomorrow"
 *    • due in ≤ 6h  → "due very soon!"
 *    • overdue       → "overdue"
 * ============================================================================
 */

import cron from "node-cron";
import { prisma } from "../../db.js";

const HOUR = 1000 * 60 * 60;

// Which reminder applies for a given number of hours left (or null if far off).
function bandFor(hoursLeft: number): { kind: string; title: string } | null {
  if (hoursLeft <= 0) return { kind: "overdue", title: "❗ Overdue" };
  if (hoursLeft <= 6) return { kind: "due_6h", title: "🚨 Due very soon!" };
  if (hoursLeft <= 24) return { kind: "due_1d", title: "⏰ Due tomorrow" };
  if (hoursLeft <= 72) return { kind: "due_3d", title: "📅 Coming up in 3 days" };
  return null;
}

function friendlyDue(due: Date): string {
  return due.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

// The core check: create any missing reminders. Returns how many it created.
export async function runReminderCheck(): Promise<number> {
  const items = await prisma.assignment.findMany({
    where: { dueDate: { not: null }, status: { not: "Completed" } },
  });

  const now = Date.now();
  let created = 0;

  for (const a of items) {
    if (!a.dueDate) continue;
    const hoursLeft = (a.dueDate.getTime() - now) / HOUR;
    const band = bandFor(hoursLeft);
    if (!band) continue; // too far away to remind yet

    // Only make this reminder if we haven't already made one of this kind.
    const already = await prisma.notification.findFirst({
      where: { assignmentId: a.id, kind: band.kind },
    });
    if (already) continue;

    const dueStr = friendlyDue(a.dueDate);
    const message =
      band.kind === "overdue"
        ? `"${a.title}" was due ${dueStr}. Try to finish it soon!`
        : `"${a.title}" is due ${dueStr}.`;

    await prisma.notification.create({
      data: {
        assignmentId: a.id,
        kind: band.kind,
        title: band.title,
        message,
      },
    });
    created += 1;
  }

  return created;
}

// Start the scheduler: run once now, then every 5 minutes.
export function startScheduler(): void {
  runReminderCheck()
    .then((n) => n > 0 && console.log(`🔔 Created ${n} reminder(s) at startup.`))
    .catch((err) => console.error("Reminder check failed:", err));

  // Cron pattern "*/5 * * * *" = every 5 minutes.
  cron.schedule("*/5 * * * *", () => {
    runReminderCheck().catch((err) =>
      console.error("Scheduled reminder check failed:", err)
    );
  });

  console.log("🔔 Reminder scheduler started (checks every 5 minutes).");
}
