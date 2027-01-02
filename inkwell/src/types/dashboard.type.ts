import type { ChallengeKind } from "@/generated/prisma/enums";
import type { SECTIONS } from "@/server/dashboard/sections.rules";

export type DashboardSection = (typeof SECTIONS)[number];

export type ChallengeSetting = `challenge:${ChallengeKind}`;

// What has a switch in the settings: a section, or a kind of challenge in its section.
export type DashboardSetting = DashboardSection | ChallengeSetting;

// One in the settings: whether the reader chose to show it, and whether
// their plan leaves it out, which keeps their choice for later.
export type SectionChoice = { section: DashboardSetting; isShown: boolean; isLocked: boolean };

export type SaveSectionResult = { error?: string };

// Where the shown sections go: beside "Currently reading", in the row under it, in the two
// columns after it, and in the rows after them.
export type DashboardLayout = {
  beside?: DashboardSection;
  under?: DashboardSection;
  right: DashboardSection[];
  left: DashboardSection[];
  rest: { section: DashboardSection; isWide: boolean }[];
};
