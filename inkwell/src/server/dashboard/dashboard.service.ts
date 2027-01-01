import "server-only";
import * as userModel from "@/server/auth/user.model";
import { getStartedCards } from "@/server/challenges/challenge.service";
import { ValidationError } from "@/server/errors";
import { lockedSections } from "@/server/plan/plan.rules";
import type { DashboardSetting } from "@/types/dashboard.type";
import { isLockedSetting, sectionChoices, shownChallenges, shownSections, withSection } from "./sections.rules";

const hiddenOf = async (userId: string) => (await userModel.findUserById(userId))?.hiddenSections ?? [];

export async function getSectionChoices(userId: string) {
  return sectionChoices(await hiddenOf(userId), lockedSections());
}

// The sections the reader shows, and those of them a year has: one with no challenge
// started has no place for them, so nothing moves once the others load.
export async function getYearSections(userId: string, year: number) {
  const [choices, started] = await Promise.all([getSectionChoices(userId), getStartedCards(userId, year)]);
  const shown = shownSections(choices);
  const kinds = shownChallenges(choices);
  const hasChallenges = started.some(({ kind }) => kinds.includes(kind));
  return { shown, sections: shown.filter((section) => section !== "challenges" || hasChallenges) };
}

// The kinds of challenge the reader shows in their section.
export async function getShownChallenges(userId: string) {
  return shownChallenges(await getSectionChoices(userId));
}

export async function setSectionShown(userId: string, section: DashboardSetting, isShown: boolean) {
  if (isLockedSetting(section, lockedSections())) throw new ValidationError("That isn't included in your plan.");
  await userModel.setHiddenSections(userId, withSection(await hiddenOf(userId), section, isShown));
}
