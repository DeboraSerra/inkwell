import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { BackToList } from "@/components/pages/journal/BackToList";
import type { NotebookPageState } from "@/types/journal.type";

const show = (state: NotebookPageState) =>
  render(
    <PageStateProvider state={state}>
      <BackToList year={2026} slug='statistics'>
        All statistics
      </BackToList>
    </PageStateProvider>,
  );
const back = () => screen.getByRole("button", { name: "All statistics" });

it("goes back to its section's list, over the corner that turns the page", () => {
  show("shown");
  expect(back().getAttribute("href")).toBe("/journal/2026/statistics");
  expect(back().className).toContain("z-30");
});

it("stays under a page that's turning", () => {
  show("turning");
  expect(back().className).not.toContain("z-30");
});
