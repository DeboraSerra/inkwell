import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ExtensionGuide } from "@/components/common/ExtensionGuide";
import { toast } from "@/components/ui/toast";
import { hideExtensionGuide } from "@/server/dashboard/dashboard.controller";
import { expectAccessible } from "../a11y";

vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("@/server/dashboard/dashboard.controller", () => ({ hideExtensionGuide: vi.fn() }));

beforeEach(() => vi.clearAllMocks());

describe("ExtensionGuide", () => {
  it("explains the extension in three steps, with the token and Amazon links", async () => {
    render(<ExtensionGuide />);
    expect(screen.getByRole("region", { name: "Import your Kindle library" })).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByRole("link", { name: "Create a token" }).getAttribute("href")).toBe("/settings?tab=tokens");
    expect(screen.getByRole("link", { name: "Manage Your Content and Devices" }).getAttribute("href")).toContain("/hz/mycd/digital-console/contentlist");
    await expectAccessible();
  });

  it("says to load it unpacked until there's a store address", () => {
    render(<ExtensionGuide />);
    expect(screen.queryByRole("link", { name: "Install the extension" })).toBeNull();
    expect(screen.getByText(/Load unpacked/)).toBeTruthy();
  });

  it("links to the store once there is one", () => {
    render(<ExtensionGuide extensionUrl='https://chromewebstore.google.com/detail/x' />);
    expect(screen.getByRole("link", { name: "Install the extension" }).getAttribute("href")).toBe("https://chromewebstore.google.com/detail/x");
    expect(screen.queryByText(/Load unpacked/)).toBeNull();
  });

  it("hides itself, saying where it still is", async () => {
    render(<ExtensionGuide />);
    await userEvent.click(screen.getByRole("button", { name: "Hide the extension guide" }));
    expect(hideExtensionGuide).toHaveBeenCalled();
    await waitFor(() => expect(toast.add).toHaveBeenCalledWith({ description: "Guide hidden. You can still find it in Settings → Extension tokens." }));
  });

  it("can't be hidden in the settings, where the token is made on the same page", async () => {
    render(<ExtensionGuide isInSettings />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("link", { name: "Create a token" })).toBeNull();
    expect(screen.getByText(/^Create a token below and paste it/)).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Import your Kindle library" })).toBeTruthy();
  });
});
