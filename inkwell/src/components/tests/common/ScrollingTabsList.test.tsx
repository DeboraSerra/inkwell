import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ScrollingTabsList } from "@/components/common/ScrollingTabsList";
import { Tabs, TabsTrigger } from "@/components/ui/tabs";
import { expectAccessible } from "../a11y";

const TABS = ["Wishlist", "TBR", "Reading", "Finished", "DNF", "Owned"];

const tabs = (value: string) => (
  <Tabs value={value}>
    <ScrollingTabsList aria-label='Shelves' active={value}>
      {TABS.map((it) => (
        <TabsTrigger key={it} value={it}>
          {it}
        </TabsTrigger>
      ))}
    </ScrollingTabsList>
  </Tabs>
);

describe("ScrollingTabsList", () => {
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  afterEach(() => scrollIntoView.mockClear());

  it("keeps the tabs on one row that scrolls sideways", () => {
    render(tabs("TBR"));
    const list = screen.getByRole("tablist", { name: "Shelves" });
    expect([...list.classList]).toEqual(expect.arrayContaining(["flex-nowrap", "overflow-x-auto", "scrollbar-none"]));
    expect(list.classList.contains("flex-wrap")).toBe(false);
  });

  it("brings the active tab into view, and again when it changes", () => {
    const { rerender } = render(tabs("TBR"));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(screen.getByRole("tab", { name: "TBR" }));

    rerender(tabs("Owned"));
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(scrollIntoView.mock.contexts[1]).toBe(screen.getByRole("tab", { name: "Owned" }));
    expect(scrollIntoView).toHaveBeenLastCalledWith({ block: "nearest", inline: "nearest" });
  });

  it("is accessible", async () => {
    const { container } = render(tabs("Reading"));
    await expectAccessible(container);
  });
});
