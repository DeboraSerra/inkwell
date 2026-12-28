"use server";

// Server actions for the reading challenges. Everything exported here is a public
// endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import type { ChallengeResult, DealResult, SuggestionsResult } from "@/types/challenges.type";
import { bingoDealInput, challengeGenreInput, challengeIdInput, challengeKindInput, challengeLookInput, challengeYearInput, suggestionsInput } from "./challenge.schema";
import * as challengeService from "./challenge.service";

const INVALID_REQUEST = "That challenge couldn't be read. Reload the page and try again.";

const save = async (change: () => Promise<unknown>): Promise<ChallengeResult> => {
  try {
    await change();
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
  revalidatePath("/journal/[year]/[[...page]]", "page");
  return {};
};

export async function startChallenge(year: unknown, kind: unknown, genre: unknown = "", bingo?: unknown): Promise<ChallengeResult> {
  const user = await requireUser();
  const parsedYear = challengeYearInput.safeParse(year);
  const parsedKind = challengeKindInput.safeParse(kind);
  const parsedGenre = challengeGenreInput.safeParse(genre);
  const parsedBingo = bingoDealInput.safeParse(bingo);
  if (!parsedYear.success || !parsedKind.success || !parsedGenre.success || !parsedBingo.success) return { error: INVALID_REQUEST };
  let place: number | undefined;
  const { error } = await save(async () => {
    place = await challengeService.startChallenge(user.id, parsedYear.data, parsedKind.data, parsedGenre.data, parsedBingo.data);
  });
  return error ? { error } : { place };
}

export async function dealBingo(year: unknown): Promise<DealResult> {
  const user = await requireUser();
  const parsedYear = challengeYearInput.safeParse(year);
  if (!parsedYear.success) return { error: INVALID_REQUEST };
  try {
    return { card: await challengeService.dealBingo(user.id, parsedYear.data) };
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
}

export async function loadSuggestions(id: unknown, place: unknown): Promise<SuggestionsResult> {
  const user = await requireUser();
  const square = suggestionsInput.safeParse({ id, place });
  if (!square.success) return { error: INVALID_REQUEST };
  try {
    return { suggestions: await challengeService.suggestBooks(user.id, square.data.id, square.data.place) };
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
}

export async function changeChallengeLook(id: unknown, look: unknown): Promise<ChallengeResult> {
  const user = await requireUser();
  const parsedId = challengeIdInput.safeParse(id);
  const parsedLook = challengeLookInput.safeParse(look);
  if (!parsedId.success || !parsedLook.success) return { error: INVALID_REQUEST };
  return save(() => challengeService.changeLook(user.id, parsedId.data, parsedLook.data));
}

export async function removeChallenge(id: unknown): Promise<ChallengeResult> {
  const user = await requireUser();
  const parsedId = challengeIdInput.safeParse(id);
  if (!parsedId.success) return { error: INVALID_REQUEST };
  return save(() => challengeService.removeChallenge(user.id, parsedId.data));
}
