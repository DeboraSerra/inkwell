import { z } from "zod";
import { BingoShape, ChallengeKind, ChallengeLook } from "@/generated/prisma/enums";
import { AUTHORS_PER_CARD, GENRES_PER_CARD } from "./challenge.rules";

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
