/**
 * ============================================================================
 *  dates.ts — small helpers for showing due dates nicely.
 * ============================================================================
 *  Keeping this logic in one file means every card shows dates the SAME way,
 *  and if we want to change the wording later, we change it in one place.
 * ============================================================================
 */

// How urgent is a due date? Drives the card's color highlight.
export type Urgency = "overdue" | "due24" | "due48" | "normal" | "none";

/** Milliseconds in one hour — handy for the math below. */
const HOUR = 1000 * 60 * 60;

/** Work out the urgency level from an ISO date string (or null). */
export function dueUrgency(dueIso: string | null): Urgency {
  if (!dueIso) return "none";
  const due = new Date(dueIso).getTime();
  const now = Date.now();
  const hoursLeft = (due - now) / HOUR;

  if (hoursLeft < 0) return "overdue";
  if (hoursLeft <= 24) return "due24";
  if (hoursLeft <= 48) return "due48";
  return "normal";
}

/** A friendly sentence like "Due in 3 days" or "Overdue by 2 days". */
export function formatDueDate(dueIso: string | null): string {
  if (!dueIso) return "No due date";

  const due = new Date(dueIso);
  const now = new Date();
  const msLeft = due.getTime() - now.getTime();
  const dayMs = HOUR * 24;
  const daysLeft = Math.round(msLeft / dayMs);

  if (msLeft < 0) {
    const daysOver = Math.abs(daysLeft);
    if (daysOver === 0) return "Overdue (today)";
    return `Overdue by ${daysOver} day${daysOver === 1 ? "" : "s"}`;
  }
  if (daysLeft === 0) return "Due today";
  if (daysLeft === 1) return "Due tomorrow";
  return `Due in ${daysLeft} days`;
}

/** Turn minutes into "1h 30m" style text. */
export function formatMinutes(min: number | null): string | null {
  if (min === null || min === undefined) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
