import type { DashboardSection } from "@/types/dashboard.type";

// What a plan leaves out. There are no plans yet, so nothing is: Phase 15 picks
// the list by the reader's plan here. A section in it is off the dashboard, and
// its switch in the settings is disabled.
const LOCKED_SECTIONS: readonly DashboardSection[] = [];

export const lockedSections = () => LOCKED_SECTIONS;
