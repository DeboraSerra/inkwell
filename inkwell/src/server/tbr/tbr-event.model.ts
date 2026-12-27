import "server-only";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";
import type { NewTbrEvent } from "@/types/tbr.type";

// The caller must have checked that these books belong to the user: an insert
// has no row to filter on.
export function createTbrEvents(userId: string, events: NewTbrEvent[], db: Db = prisma) {
  return db.tbrEvent.createMany({ data: events.map((event) => ({ ...event, userId })) });
}
