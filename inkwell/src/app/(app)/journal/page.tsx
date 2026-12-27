import { journalPath } from "@/lib/journal-pages";
import { requireUser } from "@/server/auth/auth.guard";
import { currentYear } from "@/server/goals/goal.rules";
import { redirect } from "next/navigation";

// This year's notebook.
export default async function JournalHome() {
  await requireUser();
  redirect(journalPath(currentYear()));
}
