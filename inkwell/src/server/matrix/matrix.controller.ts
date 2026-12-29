"use server";

// Server action for the book matrix. Everything exported here is a public endpoint, so
// it authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import type { ChooseBookResult } from "@/types/matrix.type";
import { matrixChoiceInput } from "./matrix.schema";
import * as matrixService from "./matrix.service";

export async function chooseBook(year: unknown, likedReadId: unknown, otherReadId: unknown): Promise<ChooseBookResult> {
  const user = await requireUser();
  const choice = matrixChoiceInput.safeParse({ year, likedReadId, otherReadId });
  if (!choice.success) return { error: "That choice couldn't be read. Reload the page and try again." };
  try {
    await matrixService.chooseBook(user.id, choice.data.year, choice.data.likedReadId, choice.data.otherReadId);
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
  revalidatePath("/journal/[year]/[[...page]]", "page");
  return {};
}
