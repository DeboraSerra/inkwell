import { ChallengeKind } from "@/generated/prisma/enums";
import type { ChallengeSetting, DashboardSection, DashboardSetting, SectionChoice } from "@/types/dashboard.type";

// The dashboard sections a reader can hide, in the settings' order. "Currently
// reading" isn't one: it's the only place to log reading.
export const SECTIONS = ["calendar", "months", "goals", "pages", "formats", "genres", "authors", "challenges"] as const;

// The challenges of one kind, which can be hidden on their own (F36).
const challengeSetting = (kind: ChallengeKind): ChallengeSetting => `challenge:${kind}`;

const CHALLENGE_SETTINGS = Object.values(ChallengeKind).map(challengeSetting);

// Everything with a switch.
export const SETTINGS: readonly DashboardSetting[] = [...SECTIONS, ...CHALLENGE_SETTINGS];

const isSection = (setting: DashboardSetting): setting is DashboardSection => SECTIONS.some((section) => section === setting);

// The plan leaves out the kinds of challenge with their section.
export const isLockedSetting = (setting: DashboardSetting, locked: readonly DashboardSection[]) =>
  locked.includes(isSection(setting) ? setting : "challenges");

// `hidden` is what's stored, so names no longer in the list are skipped.
export const sectionChoices = (hidden: readonly string[], locked: readonly DashboardSection[]): SectionChoice[] =>
  SETTINGS.map((section) => ({ section, isShown: !hidden.includes(section), isLocked: isLockedSetting(section, locked) }));

export const shownSections = (choices: SectionChoice[]) =>
  choices.filter(({ isShown, isLocked }) => isShown && !isLocked).map(({ section }) => section).filter(isSection);

export const shownChallenges = (choices: SectionChoice[]) =>
  Object.values(ChallengeKind).filter((kind) => choices.some(({ section, isShown, isLocked }) => section === challengeSetting(kind) && isShown && !isLocked));

export const withSection = (hidden: readonly string[], section: DashboardSetting, isShown: boolean) =>
  SETTINGS.filter((name) => (name === section ? !isShown : hidden.includes(name)));
