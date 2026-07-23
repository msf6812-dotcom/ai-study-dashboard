/**
 * ============================================================================
 *  Notifications module — read & manage in-app reminders.
 * ============================================================================
 *
 *    GET  /api/notifications           → list + unread count
 *    POST /api/notifications/:id/read  → mark one as read
 *    POST /api/notifications/read-all  → mark all as read
 *    POST /api/notifications/check     → run the reminder check right now
 *                                        (handy for testing / demos)
 * ============================================================================
 */

import { Router } from "express";
import { prisma } from "../../db.js";
import { runReminderCheck } from "./notifications.service.js";

export const notificationsRouter = Router();

// GET all notifications + how many are unread.
notificationsRouter.get("/", async (_req, res) => {
  try {
    const items = await prisma.notification.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    const unreadCount = items.filter((n) => !n.read).length;
    res.json({
      unreadCount,
      items: items.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        kind: n.kind,
        read: n.read,
        assignmentId: n.assignmentId,
        createdAt: n.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("GET notifications failed:", err);
    res.status(500).json({ error: "Could not load notifications" });
  }
});

// Mark one as read.
notificationsRouter.post("/:id/read", async (req, res) => {
  try {
    await prisma.notification.update({
      where: { id: req.params.id },
      data: { read: true },
    });
    res.json({ ok: true });
  } catch (err) {
    console.error("Mark read failed:", err);
    res.status(404).json({ error: "Notification not found" });
  }
});

// Mark ALL as read.
notificationsRouter.post("/read-all", async (_req, res) => {
  try {
    await prisma.notification.updateMany({
      where: { read: false },
      data: { read: true },
    });
    res.json({ ok: true });
  } catch (err) {
    console.error("Mark all read failed:", err);
    res.status(500).json({ error: "Could not mark all read" });
  }
});

// Run the reminder check on demand (so you don't have to wait for the cron job).
notificationsRouter.post("/check", async (_req, res) => {
  try {
    const created = await runReminderCheck();
    res.json({ created });
  } catch (err) {
    console.error("Manual reminder check failed:", err);
    res.status(500).json({ error: "Reminder check failed" });
  }
});
