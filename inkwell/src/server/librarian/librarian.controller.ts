"use server";

// Server actions for the Librarian. Everything exported here is a public
// endpoint, so each one authenticates and validates its own input.
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError, ValidationError } from "@/server/errors";
import type { LibrarianPick, LoadDiceBooksResult, PickBookResult } from "@/types/librarian.type";
import { answersSchema, forChallengesSchema, pickedSchema, rollSchema } from "./librarian.schema";
import * as librarianService from "./librarian.service";

const INVALID_REQUEST = "That request isn't valid.";

async function toResult(pick: Promise<LibrarianPick>): Promise<PickBookResult> {
  try {
    return await pick;
  } catch (error) {
    if (error instanceof ValidationError) return { error: error.message };
    // Removed from the library just as it was picked.
    if (error instanceof DomainError) return { error: "That book is gone from your library. Pick again." };
    throw error;
  }
}

export async function pickAnyBook(picked: unknown, forChallenges: unknown): Promise<PickBookResult> {
  const user = await requireUser();
  const parsed = pickedSchema.safeParse(picked);
  const parsedFor = forChallengesSchema.safeParse(forChallenges);
  if (!parsed.success || !parsedFor.success) return { error: INVALID_REQUEST };
  return toResult(librarianService.pickAnyBook(user.id, parsed.data, parsedFor.data));
}

export async function pickByAnswers(answers: unknown, picked: unknown, forChallenges: unknown): Promise<PickBookResult> {
  const user = await requireUser();
  const parsedAnswers = answersSchema.safeParse(answers);
  const parsedPicked = pickedSchema.safeParse(picked);
  const parsedFor = forChallengesSchema.safeParse(forChallenges);
  if (!parsedAnswers.success || !parsedPicked.success || !parsedFor.success) return { error: INVALID_REQUEST };
  return toResult(librarianService.pickByAnswers(user.id, parsedAnswers.data, parsedPicked.data, parsedFor.data));
}

export async function loadDiceBooks(): Promise<LoadDiceBooksResult> {
  const user = await requireUser();
  return { books: await librarianService.listDiceBooks(user.id) };
}

export async function rollDice(bookIds: unknown): Promise<PickBookResult> {
  const user = await requireUser();
  const parsed = rollSchema.safeParse(bookIds);
  if (!parsed.success) return { error: INVALID_REQUEST };
  return toResult(librarianService.rollDice(user.id, parsed.data));
}
