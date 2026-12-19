import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Synopsis } from "@/components/pages/books/details/Synopsis";
import { expectAccessible } from "../../../a11y";

// jsdom has no layout, so a cut-off text is faked by its heights.
const folded = (cut: boolean) => {
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(cut ? 200 : 80);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(80);
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Synopsis", () => {
  it("folds a long synopsis, and unfolds it on Show more", async () => {
    folded(true);
    render(<Synopsis text='A long synopsis.' />);
    const text = screen.getByText("A long synopsis.");
    expect(text.className).toContain("line-clamp-4");
    const button = screen.getByRole("button", { name: "Show more" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(button.getAttribute("aria-controls")).toBe(text.id);
    await userEvent.click(button);
    expect(text.className).not.toContain("line-clamp-4");
    expect(screen.getByRole("button", { name: "Show less" }).getAttribute("aria-expanded")).toBe("true");
    await expectAccessible();
  });

  it("has no button when it all fits", () => {
    folded(false);
    render(<Synopsis text='Short.' />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
