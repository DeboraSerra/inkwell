import { expect, it } from "vitest";
import { lockedSections } from "@/server/plan/plan.rules";

it("leaves nothing out while there are no plans", () => {
  expect(lockedSections()).toEqual([]);
});
