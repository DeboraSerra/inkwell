import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Settings } from "@/components/pages/settings";
import { expectAccessible } from "../../a11y";

vi.mock("@/components/pages/settings/Profile", () => ({ Profile: () => <p>Profile page</p> }));
vi.mock("@/components/pages/settings/Dashboard", () => ({ Dashboard: () => <p>Dashboard page</p> }));
vi.mock("@/components/pages/settings/Journal", () => ({ Journal: () => <p>Journal page</p> }));
vi.mock("@/components/pages/settings/Tokens", () => ({ Tokens: () => <p>Tokens page</p> }));

describe("Settings", () => {
  it("has a Profile, an Extension tokens, a Dashboard and a Journal tab, each showing its page", async () => {
    render(<Settings />);
    expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toBeTruthy();
    expect(screen.getByRole("tablist", { name: "Settings" })).toBeTruthy();
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Profile", "Extension tokens", "Dashboard", "Journal"]);
    await userEvent.click(screen.getByRole("tab", { name: "Extension tokens" }));
    expect(screen.getByText("Tokens page")).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: "Dashboard" }));
    expect(screen.getByText("Dashboard page")).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: "Journal" }));
    expect(screen.getByText("Journal page")).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: "Profile" }));
    expect(screen.getByText("Profile page")).toBeTruthy();
    await expectAccessible();
  });

  it("opens on the tab a link names, and on Profile for anything else", () => {
    const { unmount } = render(<Settings tab='tokens' />);
    expect(screen.getByRole("tab", { name: "Extension tokens", selected: true })).toBeTruthy();
    unmount();
    render(<Settings tab='nope' />);
    expect(screen.getByRole("tab", { name: "Profile", selected: true })).toBeTruthy();
  });
});
