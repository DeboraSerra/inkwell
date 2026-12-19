"use server";

// Server actions for AI enrichment. Everything exported here is a public
// endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import { enrichDocumentSchema, enrichDocumentsSchema } from "./enrichment.schema";
import * as enrichmentService from "./enrichment.service";
import type { EnrichDocumentResult, EnrichmentOutcome } from "@/types/enrichment.type";

const RESULTS: Record<EnrichmentOutcome, EnrichDocumentResult> = {
  enriched: { message: "Genres, tropes and tags added." },
  "already-enriched": { message: "It already has its genres and tags." },
  failed: { error: "Couldn't get genres and tags this time. Try again later." },
  "gave-up": { error: "This document couldn't be enriched after several tries." },
};

// Sends one of the reader's own private documents to the AI, because they
// asked (8.2e). Rate-limited by the service.
export async function enrichDocument(userBookId: unknown): Promise<EnrichDocumentResult> {
  const user = await requireUser();
  const parsed = enrichDocumentSchema.safeParse({ userBookId });
  if (!parsed.success) return { error: "That request isn't valid." };
  try {
    const outcome = await enrichmentService.enrichOwnDocument(user.id, parsed.data.userBookId);
    if (outcome === "enriched") revalidatePath("/books/shelves");
    return RESULTS[outcome];
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
}

const sentResult = (sent: number): EnrichDocumentResult => {
  if (sent === 0) return { error: "None of the selected books are documents waiting for genres and tags." };
  const documents = sent === 1 ? "1 document" : `${sent} documents`;
  return { message: `Sent ${documents} to the AI. Their genres and tags appear within a day.` };
};

const sendDocuments = async (userId: string, userBookIds?: string[]) => {
  try {
    return sentResult((await enrichmentService.submitOwnDocumentsBatch(userId, userBookIds)).sent);
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
};

// The selected books' private documents, sent as one Message Batch because the
// reader asked (8.2e). Rate-limited by the service; shared books are skipped.
export async function enrichDocuments(userBookIds: unknown): Promise<EnrichDocumentResult> {
  const user = await requireUser();
  const parsed = enrichDocumentsSchema.safeParse({ userBookIds });
  if (!parsed.success) return { error: "That request isn't valid." };
  return sendDocuments(user.id, parsed.data.userBookIds);
}

// Every private document in the reader's library still waiting, chosen
// instead of the selection in the same dialog (8.2e).
export async function enrichAllDocuments(): Promise<EnrichDocumentResult> {
  const user = await requireUser();
  return sendDocuments(user.id);
}

// How many documents "all" would send, shown in that dialog.
export async function countDocumentsToEnrich(): Promise<number> {
  const user = await requireUser();
  return enrichmentService.countOwnDocumentsToEnrich(user.id);
}
