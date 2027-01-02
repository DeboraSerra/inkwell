"use server";

// Server actions for the journal's notebooks. Everything exported here is a
// public endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import type { SaveCoverResult, SaveJournalSectionResult } from "@/types/journal.type";
import { NOTEBOOK_WIDTH_COOKIE } from "./notebook.request";
import { journalSectionSchema, parseCover } from "./notebook.schema";
import * as notebookService from "./notebook.service";

export async function saveCover(year: unknown, message: unknown): Promise<SaveCoverResult> {
  const user = await requireUser();
  const { cover, error } = parseCover(year, message);
  if (!cover) return { error };
  try {
    await notebookService.saveCover(user.id, cover);
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
  revalidatePath(`/journal/${cover.year}`);
  return {};
}

// Takes a section out of every year of the reader's own journal, or puts it back (F39).
export async function setJournalSectionShown(slug: unknown, isShown: unknown): Promise<SaveJournalSectionResult> {
  const user = await requireUser();
  const parsed = journalSectionSchema.safeParse({ slug, isShown });
  if (!parsed.success) return { error: "That request isn't valid." };
  await notebookService.setJournalSectionShown(user.id, parsed.data.slug, parsed.data.isShown);
  // The sidebar has the sections too, on every page.
  revalidatePath("/", "layout");
  return {};
}

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

// Remembers whether this browser's notebook has two pages side by side. It's
// about the screen, not the reader, and only the server reads it. Setting it also
// brings the open page again, with its pages counted for that width.
export async function rememberNotebookWidth(isWide: unknown): Promise<void> {
  await requireUser();
  if (typeof isWide !== "boolean") return;
  (await cookies()).set(NOTEBOOK_WIDTH_COOKIE, isWide ? "wide" : "narrow", {
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
