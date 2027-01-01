"use server";

// Server actions for the reading challenges. Everything exported here is a public
// endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import type { ChallengeResult, ChoicesResult, DealNamesResult, DealResult, StartCustomResult, SuggestionsResult } from "@/types/challenges.type";
import { bingoDealInput, cardNamesInput, challengeGenreInput, challengeIdInput, challengeKindInput, challengeLookInput, challengeYearInput, newReadInput, parseCustom, squareInput } from "./challenge.schema";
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

export async function startChallenge(year: unknown, kind: unknown, genre: unknown = "", bingo?: unknown, names?: unknown): Promise<ChallengeResult> {
  const user = await requireUser();
  const parsedYear = challengeYearInput.safeParse(year);
  const parsedKind = challengeKindInput.safeParse(kind);
  const parsedGenre = challengeGenreInput.safeParse(genre);
  const parsedBingo = bingoDealInput.safeParse(bingo);
  const parsedNames = cardNamesInput.safeParse(names);
  if (!parsedYear.success || !parsedKind.success || !parsedGenre.success || !parsedBingo.success || !parsedNames.success) return { error: INVALID_REQUEST };
  let place: number | undefined;
  const { error } = await save(async () => {
    place = await challengeService.startChallenge(user.id, parsedYear.data, parsedKind.data, parsedGenre.data, parsedBingo.data, parsedNames.data);
  });
  return error ? { error } : { place };
}

// `typed` is the name, and the prompts as text, one on each line.
export async function startCustom(year: unknown, typed: unknown): Promise<StartCustomResult> {
  const user = await requireUser();
  const parsedYear = challengeYearInput.safeParse(year);
  if (!parsedYear.success) return { error: INVALID_REQUEST };
  const { card, ...refused } = parseCustom(typed);
  if (!card) return refused;
  let place: number | undefined;
  const { error } = await save(async () => {
    place = await challengeService.startCustom(user.id, parsedYear.data, card);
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

async function dealNames(userId: string, year: unknown, deal: (userId: string, year: number) => Promise<string[]>): Promise<DealNamesResult> {
  const parsedYear = challengeYearInput.safeParse(year);
  if (!parsedYear.success) return { error: INVALID_REQUEST };
  try {
    return { card: await deal(userId, parsedYear.data) };
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
}

export async function dealAuthors(year: unknown): Promise<DealNamesResult> {
  const user = await requireUser();
  return dealNames(user.id, year, challengeService.dealAuthors);
}

export async function dealGenres(year: unknown): Promise<DealNamesResult> {
  const user = await requireUser();
  return dealNames(user.id, year, challengeService.dealGenres);
}

export async function loadSuggestions(id: unknown, place: unknown): Promise<SuggestionsResult> {
  const user = await requireUser();
  const square = squareInput.safeParse({ id, place });
  if (!square.success) return { error: INVALID_REQUEST };
  try {
    return { suggestions: await challengeService.suggestBooks(user.id, square.data.id, square.data.place) };
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
}

export async function loadSquareChoices(id: unknown, place: unknown): Promise<ChoicesResult> {
  const user = await requireUser();
  const square = squareInput.safeParse({ id, place });
  if (!square.success) return { error: INVALID_REQUEST };
  try {
    return { choices: await challengeService.listSquareChoices(user.id, square.data.id, square.data.place) };
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
}

export async function changeSquareBook(id: unknown, place: unknown, readId: unknown): Promise<ChallengeResult> {
  const user = await requireUser();
  const square = squareInput.safeParse({ id, place });
  const read = newReadInput.safeParse(readId);
  if (!square.success || !read.success) return { error: INVALID_REQUEST };
  return save(() => challengeService.changeSquareBook(user.id, square.data.id, square.data.place, read.data));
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
