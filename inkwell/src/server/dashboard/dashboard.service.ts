import "server-only";
import * as userModel from "@/server/auth/user.model";
import { ValidationError } from "@/server/errors";
import { lockedSections } from "@/server/plan/plan.rules";
import type { DashboardSection } from "@/types/dashboard.type";
import { sectionChoices, shownSections, withSection } from "./sections.rules";

const hiddenOf = async (userId: string) => (await userModel.findUserById(userId))?.hiddenSections ?? [];

export async function getSectionChoices(userId: string) {
  return sectionChoices(await hiddenOf(userId), lockedSections());
}

export async function getShownSections(userId: string) {
  return shownSections(await getSectionChoices(userId));
}

export async function setSectionShown(userId: string, section: DashboardSection, isShown: boolean) {
  if (lockedSections().includes(section)) throw new ValidationError("That isn't included in your plan.");
  await userModel.setHiddenSections(userId, withSection(await hiddenOf(userId), section, isShown));
}
