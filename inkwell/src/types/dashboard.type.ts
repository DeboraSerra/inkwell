import type { SECTIONS } from "@/server/dashboard/sections.rules";

export type DashboardSection = (typeof SECTIONS)[number];

// A section in the settings: whether the reader chose to show it, and whether
// their plan leaves it out, which keeps their choice for later.
export type SectionChoice = { section: DashboardSection; isShown: boolean; isLocked: boolean };

export type SaveSectionResult = { error?: string };

// Where the shown sections go: beside "Currently reading", in the two columns
// under it, and in the rows after them.
export type DashboardLayout = {
  beside?: DashboardSection;
  right: DashboardSection[];
  left: DashboardSection[];
  rest: { section: DashboardSection; isWide: boolean }[];
};
