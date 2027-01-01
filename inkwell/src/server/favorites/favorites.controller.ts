"use server";

// Server action for the books of the month. Everything exported here is a public
// endpoint, so it authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/auth.guard";
import { DomainError } from "@/server/errors";
import type { PickMonthResult } from "@/types/favorites.type";
import { monthPickInput } from "./favorites.schema";
import * as favoritesService from "./favorites.service";

export async function pickMonthBook(year: unknown, month: unknown, readId: unknown): Promise<PickMonthResult> {
  const user = await requireUser();
  const pick = monthPickInput.safeParse({ year, month, readId });
  if (!pick.success) return { error: "That book couldn't be read. Reload the page and try again." };
  try {
    await favoritesService.pickMonthBook(user.id, pick.data.year, pick.data);
  } catch (problem) {
    if (problem instanceof DomainError) return { error: problem.message };
    throw problem;
  }
  // The layout too: the sidebar gets the matrix with the second book picked (F15).
  revalidatePath("/", "layout");
  return {};
}
