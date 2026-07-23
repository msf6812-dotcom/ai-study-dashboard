/**
 * ============================================================================
 *  db.ts — the single shared database connection.
 * ============================================================================
 *
 *  PrismaClient is the auto-generated, type-safe "remote control" for our
 *  database. Instead of writing SQL by hand, we write things like:
 *
 *      prisma.studentProfile.findUnique({ where: { id: "me" } })
 *
 *  and Prisma turns that into the correct SQL for SQLite.
 *
 *  WHY ONE SHARED CLIENT?
 *  Creating a PrismaClient opens database connections. If every file made its
 *  own client, we'd waste connections and slow things down. The professional
 *  pattern is to create it ONCE here and import it everywhere else.
 *  (This is called a "singleton".)
 * ============================================================================
 */

import { PrismaClient } from "@prisma/client";

// Create the one-and-only client for the whole backend.
export const prisma = new PrismaClient();
