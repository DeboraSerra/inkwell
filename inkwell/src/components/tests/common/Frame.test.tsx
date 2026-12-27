import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Frame } from "@/components/common/Frame";
import { expectAccessible } from "../a11y";

describe("Frame", () => {
  it("is a section named by its title, each with its own heading id", async () => {
    render(
      <>
        <Frame title='Reading' action={<a href='/books'>See all</a>}>
          Books
        </Frame>
        <Frame title='Goal' className='col-span-5'>Count</Frame>
      </>,
    );
    const reading = screen.getByRole("region", { name: "Reading" });
    expect(within(reading).getByRole("heading", { level: 2, name: "Reading" })).toBeTruthy();
    expect(within(reading).getByRole("link", { name: "See all" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Goal" }).textContent).toBe("GoalCount");
    expect(screen.getByRole("region", { name: "Goal" }).className).toContain("col-span-5");
    await expectAccessible();
  });

  it("keeps the info button out of the section's name", async () => {
    render(
      <Frame title='Formats' info='Each counts.'>
        Chart
      </Frame>,
    );
    const section = within(screen.getByRole("region", { name: "Formats" }));
    fireEvent.click(section.getByRole("button", { name: "About Formats" }));
    expect(await screen.findByText("Each counts.")).toBeTruthy();
    await expectAccessible();
  });
});
