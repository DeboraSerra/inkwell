import { ResetPasswordForm } from "@/components/pages/settings/Profile/ResetPasswordForm";
import { toast } from "@/components/ui/toast";
import { changePassword } from "@/config/firebase-session";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectAccessible } from "../../a11y";

vi.mock("@/config/firebase-session", () => ({ changePassword: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const field = (name: string) => screen.getByLabelText(name) as HTMLInputElement;
const open = () => userEvent.click(screen.getByRole("button", { name: "Reset password" }));
const reset = async (current: string, next: string, repeat = next) => {
  if (!screen.queryByLabelText("Current password")) await open();
  await userEvent.clear(field("Current password"));
  await userEvent.clear(field("New password"));
  await userEvent.clear(field("Repeat new password"));
  if (current) await userEvent.type(field("Current password"), current);
  if (next) await userEvent.type(field("New password"), next);
  if (repeat) await userEvent.type(field("Repeat new password"), repeat);
  await userEvent.click(screen.getByRole("button", { name: "Reset password" }));
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(changePassword).mockResolvedValue(true);
  render(<ResetPasswordForm email='ada@example.com' />);
});

describe("ResetPasswordForm", () => {
  it("shows no fields until it's opened, and none again after Cancel", async () => {
    expect(screen.queryByLabelText("Current password")).toBeNull();
    await expectAccessible();
    await open();
    expect(document.activeElement).toBe(field("Current password"));
    await userEvent.type(field("Current password"), "old password");
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByLabelText("Current password")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Reset password" }));
    await open();
    expect(field("Current password").value).toBe("");
    expect(changePassword).not.toHaveBeenCalled();
  });

  it("asks for the new password twice", async () => {
    await reset("old password", "new password", "new passwrod");
    expect(screen.getByText("The two passwords are different.")).toBeTruthy();
    expect(field("Repeat new password").getAttribute("aria-invalid")).toBe("true");
    expect(changePassword).not.toHaveBeenCalled();
    await expectAccessible();
  });

  it("says the new passwords differ as they're typed, until they match", async () => {
    await open();
    const differ = () => screen.queryByText("The two passwords are different.");
    await userEvent.type(field("New password"), "new password");
    // Nothing is repeated yet.
    expect(differ()).toBeNull();
    await userEvent.type(field("Repeat new password"), "n");
    expect(differ()).toBeTruthy();
    // One letter missing.
    await userEvent.type(field("Repeat new password"), "ew passwor");
    expect(differ()).toBeTruthy();
    await userEvent.type(field("Repeat new password"), "d");
    expect(differ()).toBeNull();
    await userEvent.type(field("New password"), "{Backspace}");
    expect(differ()).toBeTruthy();
    await userEvent.clear(field("Repeat new password"));
    expect(differ()).toBeTruthy();
    // The current password has no say in it.
    await userEvent.type(field("Current password"), "old");
    expect(differ()).toBeTruthy();
  });

  it("changes the password of the reader's own account and closes, still signed in here", async () => {
    await open();
    await expectAccessible();
    expect(screen.getByText(/stay signed in here/)).toBeTruthy();
    await reset("old password", "new password");
    await waitFor(() => expect(toast.add).toHaveBeenCalledWith({ description: "Your password is changed. Your other devices are signed out." }));
    expect(screen.queryByLabelText("Current password")).toBeNull();
    expect(changePassword).toHaveBeenCalledExactlyOnceWith("ada@example.com", "old password", "new password");
  });

  it("shows each password on its own", async () => {
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Show new password" }));
    expect([field("Current password").type, field("New password").type]).toEqual(["password", "text"]);
  });

  it.each([
    ["", "new password", "Enter your current password.", "Current password"],
    ["old password", "short", "Use at least 8 characters for your password.", "New password"],
    ["old password", "old password", "Choose one that's different from your current password.", "New password"],
  ])("with %j and %j says so before asking Firebase", async (current, next, message, invalid) => {
    await reset(current, next);
    expect(screen.getByText(message)).toBeTruthy();
    expect(field(invalid).getAttribute("aria-invalid")).toBe("true");
    expect(changePassword).not.toHaveBeenCalled();
    await expectAccessible();
  });

  it.each([
    ["auth/invalid-credential", "That isn't your current password."],
    ["auth/weak-password", "Use at least 8 characters for your password."],
    ["auth/too-many-requests", "Too many attempts. Wait a moment and try again."],
    ["auth/network-request-failed", "Your password couldn't be changed. Please try again."],
  ])("explains %s and keeps the fields open", async (code, message) => {
    vi.mocked(changePassword).mockRejectedValue({ code });
    await reset("old password", "new password");
    expect(await screen.findByText(message)).toBeTruthy();
    expect(field("New password").value).toBe("new password");
    expect(toast.add).not.toHaveBeenCalled();
  });

  it("says the password did change when this device couldn't stay signed in", async () => {
    vi.mocked(changePassword).mockResolvedValue(false);
    await reset("old password", "new password");
    expect(await screen.findByText(/Your password is changed, but this device was signed out/)).toBeTruthy();
  });
});
