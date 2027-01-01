"use server";

import { YearSections } from "@/components/pages/dashboard/YearSections";
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import { DomainError } from "@/server/errors";
import { currentYear } from "@/server/goals/goal.rules";
import { getDashboardYears } from "@/server/stats/stats.service";
import type { SaveSectionResult } from "@/types/dashboard.type";
import type { LoadYearResult } from "@/types/stats.type";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createElement } from "react";
import * as dashboardService from "./dashboard.service";
import { EXTENSION_GUIDE_COOKIE } from "./extension-guide.rules";
import { sectionShownSchema } from "./sections.schema";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

// Hides the dashboard's extension guide on this browser.
export async function hideExtensionGuide(): Promise<void> {
  await requireUser();
  (await cookies()).set(EXTENSION_GUIDE_COOKIE, "hidden", {
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}

// The dashboard's sections for another year, rendered here: the year is never in
// the address. Only the years the select offers.
export async function loadDashboardYear(year: unknown): Promise<LoadYearResult> {
  const user = await requireUser();
  const today = readerDay(user);
  const known = (await getDashboardYears(user.id, today)).find((option) => option === year);
  if (!known) return { error: "That year isn't available." };
  const { sections } = await dashboardService.getYearSections(user.id, known);
  return { sections: createElement(YearSections, { year: known, current: currentYear(today), sections }) };
}

// Shows or hides a section of the reader's own dashboard (Phase 10e).
export async function setSectionShown(section: unknown, isShown: unknown): Promise<SaveSectionResult> {
  const user = await requireUser();
  const parsed = sectionShownSchema.safeParse({ section, isShown });
  if (!parsed.success) return { error: "That request isn't valid." };
  try {
    await dashboardService.setSectionShown(user.id, parsed.data.section, parsed.data.isShown);
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
  revalidatePath("/");
  revalidatePath("/settings");
  return {};
}
