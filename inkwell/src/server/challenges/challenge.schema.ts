import { z } from "zod";
import { ChallengeKind, ChallengeLook } from "@/generated/prisma/enums";

export const challengeYearInput = z.number().int().min(1).max(9999);
export const challengeIdInput = z.uuid();
export const challengeKindInput = z.enum(ChallengeKind);
export const challengeGenreInput = z.string().max(100);
export const challengeLookInput = z.enum(ChallengeLook);
export const suggestionsInput = z.object({ id: challengeIdInput, place: z.number().int().min(1).max(100) });
