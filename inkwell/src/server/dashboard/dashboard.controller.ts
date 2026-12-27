"use server";

import { YearSections } from "@/components/pages/dashboard/YearSections";
import { requireUser } from "@/server/auth/auth.guard";
import { getDashboardYears } from "@/server/stats/stats.service";
import type { LoadYearResult } from "@/types/stats.type";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createElement } from "react";
import { EXTENSION_GUIDE_COOKIE } from "./extension-guide.rules";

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

// Brings the guide back, from settings, and opens the dashboard to show it.
export async function showExtensionGuide(): Promise<void> {
  await requireUser();
  (await cookies()).delete(EXTENSION_GUIDE_COOKIE);
  redirect("/");
}

// The dashboard's sections for another year, rendered here: the year is never in
// the address. Only the years the select offers.
export async function loadDashboardYear(year: unknown): Promise<LoadYearResult> {
  const user = await requireUser();
  const known = (await getDashboardYears(user.id)).find((option) => option === year);
  if (!known) return { error: "That year isn't available." };
  return { sections: createElement(YearSections, { year: known }) };
}
