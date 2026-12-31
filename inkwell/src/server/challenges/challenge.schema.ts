import { z } from "zod";
import { BingoShape, ChallengeFormat, ChallengeKind, ChallengeLook } from "@/generated/prisma/enums";
import type { CustomCard, StartCustomResult } from "@/types/challenges.type";
import { AUTHORS_PER_CARD, GENRES_PER_CARD } from "./challenge.rules";
import { customPrompts, nameProblem, onOneLine, promptsProblem } from "./custom.rules";

export const challengeYearInput = z.number().int().min(1).max(9999);
export const challengeIdInput = z.uuid();
export const challengeKindInput = z.enum(ChallengeKind);
export const challengeGenreInput = z.string().max(100);
export const bingoDealInput = z.object({ prompts: z.array(z.string().max(60)).max(24), shape: z.enum(BingoShape) }).optional();
export const cardNamesInput = z.array(z.string().max(80)).max(Math.max(AUTHORS_PER_CARD, GENRES_PER_CARD)).optional();
export const challengeLookInput = z.enum(ChallengeLook);
export const squareInput = z.object({ id: challengeIdInput, place: z.number().int().min(1).max(100) });
// Null leaves the square empty.
export const newReadInput = z.uuid().nullable();

// Far above the limits, so what's refused here isn't something typed.
const customInput = z.object({ name: z.string().max(2000), format: z.enum(ChallengeFormat), prompts: z.string().max(20_000) });

// A challenge as the reader typed it, a prompt on each line.
export function parseCustom(value: unknown): { card?: CustomCard } & Pick<StartCustomResult, "error" | "field"> {
  const parsed = customInput.safeParse(value);
  if (!parsed.success) return { error: "That challenge couldn't be read. Reload the page and try again." };
  const { format } = parsed.data;
  const name = onOneLine(parsed.data.name);
  const badName = nameProblem(name);
  if (badName) return { error: badName, field: "name" };
  const prompts = customPrompts(parsed.data.prompts);
  const badPrompts = promptsProblem(prompts, format);
  return badPrompts ? { error: badPrompts, field: "prompts" } : { card: { name, format, prompts } };
}
