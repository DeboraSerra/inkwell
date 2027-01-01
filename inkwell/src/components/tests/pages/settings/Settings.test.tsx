import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Settings } from "@/components/pages/settings";
import { expectAccessible } from "../../a11y";

vi.mock("@/components/pages/settings/Profile", () => ({ Profile: () => <p>Profile page</p> }));
vi.mock("@/components/pages/settings/Dashboard", () => ({ Dashboard: () => <p>Dashboard page</p> }));
vi.mock("@/components/pages/settings/Journal", () => ({ Journal: () => <p>Journal page</p> }));
vi.mock("@/components/pages/settings/Tokens", () => ({ Tokens: () => <p>Tokens page</p> }));

// As Next does, the search params follow the browser's history.
vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  const listeners = new Set<() => void>();
  const replaceState = globalThis.history.replaceState.bind(globalThis.history);
  globalThis.history.replaceState = (...args) => {
    replaceState(...args);
    for (const listener of listeners) listener();
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  return { useSearchParams: () => new URLSearchParams(useSyncExternalStore(subscribe, () => globalThis.location.search)) };
});

const visit = (search: string) => globalThis.history.replaceState(null, "", `/settings${search}`);

beforeEach(() => visit(""));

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

  it("opens on the tab the address names, and on Profile for anything else", () => {
    visit("?tab=tokens");
    render(<Settings />);
    expect(screen.getByRole("tab", { name: "Extension tokens", selected: true })).toBeTruthy();
    act(() => visit("?tab=nope"));
    expect(screen.getByRole("tab", { name: "Profile", selected: true })).toBeTruthy();
  });

  it("follows a link to a tab from the settings, even to the one it was opened on", async () => {
    visit("?tab=journal");
    render(<Settings />);
    await userEvent.click(screen.getByRole("tab", { name: "Dashboard" }));
    expect(globalThis.location.search).toBe("?tab=dashboard");
    act(() => visit("?tab=journal"));
    expect(screen.getByText("Journal page")).toBeTruthy();
  });
});
