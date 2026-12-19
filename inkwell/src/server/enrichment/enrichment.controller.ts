"use server";

// Server actions for AI enrichment. Everything exported here is a public
// endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import { enrichBookSchema, enrichBooksSchema } from "./enrichment.schema";
import * as enrichmentService from "./enrichment.service";
import type { EnrichBookResult, EnrichmentOutcome } from "@/types/enrichment.type";

const RESULTS: Record<EnrichmentOutcome, EnrichBookResult> = {
  enriched: { message: "Genres, tropes and tags added." },
  "already-enriched": { message: "It already has its genres and tags." },
  failed: { error: "Couldn't get genres and tags this time. Try again later." },
  "gave-up": { error: "This book couldn't be enriched after several tries." },
};

// Sends one book in the reader's library to the AI because they asked: a
// shared book the automatic job missed or gave up on (8.2l), or their own
// document (8.2e). Rate-limited by the service.
export async function enrichLibraryBook(userBookId: unknown): Promise<EnrichBookResult> {
  const user = await requireUser();
  const parsed = enrichBookSchema.safeParse({ userBookId });
  if (!parsed.success) return { error: "That request isn't valid." };
  try {
    const outcome = await enrichmentService.enrichLibraryBook(user.id, parsed.data.userBookId);
    if (outcome === "enriched") revalidatePath("/books/shelves");
    return RESULTS[outcome];
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
}

const sentResult = (sent: number): EnrichBookResult => {
  if (sent === 0) return { error: "None of the selected books are waiting for genres and tags." };
  const books = sent === 1 ? "1 book" : `${sent} books`;
  return { message: `Sent ${books} to the AI. Their genres and tags appear within a day.` };
};

const sendBooks = async (userId: string, userBookIds?: string[]) => {
  try {
    return sentResult((await enrichmentService.submitLibraryBooksBatch(userId, userBookIds)).sent);
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
};

// The selected books not enriched yet, sent as a Message Batch because the
// reader asked (8.2e, 8.2l). Rate-limited by the service.
export async function enrichLibraryBooks(userBookIds: unknown): Promise<EnrichBookResult> {
  const user = await requireUser();
  const parsed = enrichBooksSchema.safeParse({ userBookIds });
  if (!parsed.success) return { error: "That request isn't valid." };
  return sendBooks(user.id, parsed.data.userBookIds);
}

// Every book in the reader's library still waiting, chosen instead of the
// selection in the same dialog (8.2e, 8.2l).
export async function enrichAllLibraryBooks(): Promise<EnrichBookResult> {
  const user = await requireUser();
  return sendBooks(user.id);
}

// How many books "all" would send, shown in that dialog.
export async function countBooksToEnrich(): Promise<number> {
  const user = await requireUser();
  return enrichmentService.countLibraryBooksToEnrich(user.id);
}
