import { journalPath } from "@/lib/journal-pages";
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import { currentYear } from "@/server/goals/goal.rules";
import { redirect } from "next/navigation";

// This year's notebook.
export default async function JournalHome() {
  redirect(journalPath(currentYear(readerDay(await requireUser()))));
}
