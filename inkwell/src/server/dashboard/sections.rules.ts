import type { DashboardSection, SectionChoice } from "@/types/dashboard.type";

// The dashboard sections a reader can hide, in the settings' order. "Currently
// reading" isn't one: it's the only place to log reading.
export const SECTIONS = ["calendar", "months", "goals", "pages", "formats", "genres", "authors"] as const;

// `hidden` is what's stored, so names no longer in the list are skipped.
export const sectionChoices = (hidden: readonly string[], locked: readonly DashboardSection[]): SectionChoice[] =>
  SECTIONS.map((section) => ({ section, isShown: !hidden.includes(section), isLocked: locked.includes(section) }));

export const shownSections = (choices: SectionChoice[]) =>
  choices.filter(({ isShown, isLocked }) => isShown && !isLocked).map(({ section }) => section);

export const withSection = (hidden: readonly string[], section: DashboardSection, isShown: boolean) =>
  SECTIONS.filter((name) => (name === section ? !isShown : hidden.includes(name)));
