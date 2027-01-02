import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createUserWithEmailAndPassword, sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";
import EmailSignInForm from "@/components/pages/login/EmailSignInForm";
import { signInWithFirebase } from "@/config/firebase-session";
import { expectAccessible } from "../../a11y";

vi.mock("@/config/firebase", () => ({ auth: { name: "auth" } }));
vi.mock("@/config/firebase-session", () => ({ signInWithFirebase: vi.fn() }));
vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
}));

const fill = async (email: string, password?: string) => {
  await userEvent.type(screen.getByLabelText("Email"), email);
  if (password !== undefined) await userEvent.type(screen.getByLabelText("Password"), password);
  // Only when creating an account.
  const repeat = screen.queryByLabelText("Repeat password");
  if (password !== undefined && repeat) await userEvent.type(repeat, password);
};
const submit = (name: string) => userEvent.click(screen.getByRole("button", { name }));
// Runs the sign-in that the form hands to signInWithFirebase.
const runSignIn = () =>
  vi.mocked(signInWithFirebase).mockImplementation(async (signIn) => {
    await signIn();
    // The real one redirects on success instead of returning.
    return undefined as never;
  });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("EmailSignInForm", () => {
  it("signs in with the trimmed email and the password, then goes to the next page", async () => {
    runSignIn();
    render(<EmailSignInForm next='/books/shelves' />);
    await expectAccessible();
    await fill("  reader@example.com ", "correct horse");
    await submit("Sign in");
    await waitFor(() => expect(signInWithEmailAndPassword).toHaveBeenCalledWith({ name: "auth" }, "reader@example.com", "correct horse"));
    expect(vi.mocked(signInWithFirebase).mock.calls[0][1]).toBe("/books/shelves");
  });

  it("starts on creating an account for someone new", () => {
    render(<EmailSignInForm isNew />);
    expect(screen.getByRole("button", { name: "Create account" })).toBeTruthy();
    expect(screen.getByLabelText("Repeat password")).toBeTruthy();
  });

  it.each([
    ["auth/invalid-credential", "Wrong email or password."],
    ["auth/too-many-requests", "Too many attempts. Wait a moment and try again."],
    ["auth/network-request-failed", "Couldn't sign you in. Please try again."],
  ])("explains %s without saying which accounts exist", async (code, message) => {
    vi.mocked(signInWithFirebase).mockRejectedValue({ code });
    render(<EmailSignInForm />);
    await fill("reader@example.com", "password1");
    await submit("Sign in");
    expect(await screen.findByText(message)).toBeTruthy();
  });

  it("shows the server's error after Firebase signed in", async () => {
    vi.mocked(signInWithFirebase).mockResolvedValue({ error: "Recent sign-in required" });
    render(<EmailSignInForm />);
    await fill("reader@example.com", "password1");
    await submit("Sign in");
    expect(await screen.findByText("Recent sign-in required")).toBeTruthy();
  });

  it("creates an account", async () => {
    runSignIn();
    render(<EmailSignInForm />);
    await userEvent.click(screen.getByRole("button", { name: "Create an account" }));
    expect((screen.getByLabelText("Password") as HTMLInputElement).autocomplete).toBe("new-password");
    await fill("new@example.com", "long enough");
    await submit("Create account");
    await waitFor(() => expect(createUserWithEmailAndPassword).toHaveBeenCalledWith({ name: "auth" }, "new@example.com", "long enough"));
  });

  it("asks a new account for at least 8 characters before calling Firebase", async () => {
    render(<EmailSignInForm />);
    await userEvent.click(screen.getByRole("button", { name: "Create an account" }));
    await fill("new@example.com", "short");
    await submit("Create account");
    expect(await screen.findByText("Use at least 8 characters for your password.")).toBeTruthy();
    expect(signInWithFirebase).not.toHaveBeenCalled();
    await expectAccessible();
  });

  it("sends the name and birthday of a new account, and never the password with them", async () => {
    runSignIn();
    render(<EmailSignInForm next='/settings' />);
    expect(screen.queryByLabelText("Name (optional)")).toBeNull();
    expect(screen.queryByRole("group", { name: "Birthday (optional)" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Create an account" }));
    await fill("new@example.com", "long enough");
    await userEvent.type(screen.getByLabelText("Name (optional)"), "Ada");
    await userEvent.type(screen.getByLabelText("Day"), "10");
    await userEvent.type(screen.getByLabelText("Month"), "12");
    await userEvent.type(screen.getByLabelText("Year"), "1990");
    await expectAccessible();
    await submit("Create account");
    await waitFor(() => expect(createUserWithEmailAndPassword).toHaveBeenCalled());
    const [, next, details] = vi.mocked(signInWithFirebase).mock.calls[0];
    expect(next).toBe("/settings");
    expect(Object.fromEntries(details as FormData)).toEqual({ name: "Ada", birthDay: "10", birthMonth: "12", birthYear: "1990" });
  });

  it("explains a bad birthday before creating the account, which can go ahead without it", async () => {
    runSignIn();
    render(<EmailSignInForm />);
    await userEvent.click(screen.getByRole("button", { name: "Create an account" }));
    await fill("new@example.com", "long enough");
    const year = screen.getByLabelText("Year");
    await userEvent.type(year, String(new Date().getFullYear() - 5));
    await submit("Create account");
    expect(await screen.findByText("Birthday: enter the day, month and year.")).toBeTruthy();
    await userEvent.type(screen.getByLabelText("Day"), "01");
    await userEvent.type(screen.getByLabelText("Month"), "01");
    await submit("Create account");
    expect(await screen.findByText("Birthday: the age must be from 13 to 120.")).toBeTruthy();
    expect(signInWithFirebase).not.toHaveBeenCalled();
    await expectAccessible();
    for (const part of ["Day", "Month", "Year"]) await userEvent.clear(screen.getByLabelText(part));
    await submit("Create account");
    await waitFor(() => expect(createUserWithEmailAndPassword).toHaveBeenCalled());
    expect(screen.queryByText(/the age must be/)).toBeNull();
  });

  it("sends no details when signing in", async () => {
    runSignIn();
    render(<EmailSignInForm />);
    await fill("reader@example.com", "password1");
    await submit("Sign in");
    await waitFor(() => expect(signInWithFirebase).toHaveBeenCalled());
    expect(vi.mocked(signInWithFirebase).mock.calls[0][2]).toBeUndefined();
  });

  it("empties the password, but not the email, when moving between signing in and creating an account", async () => {
    render(<EmailSignInForm />);
    const value = (name: string) => (screen.getByLabelText(name) as HTMLInputElement).value;
    await fill("reader@example.com", "password1");
    await userEvent.click(screen.getByRole("button", { name: "Show password" }));
    await userEvent.click(screen.getByRole("button", { name: "Create an account" }));
    expect([value("Email"), value("Password"), value("Repeat password")]).toEqual(["reader@example.com", "", ""]);
    // Hidden again too.
    expect((screen.getByLabelText("Password") as HTMLInputElement).type).toBe("password");
    await userEvent.type(screen.getByLabelText("Password"), "long enough");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect([value("Email"), value("Password")]).toEqual(["reader@example.com", ""]);
  });

  it("asks a new account for the same password twice", async () => {
    runSignIn();
    render(<EmailSignInForm />);
    expect(screen.queryByLabelText("Repeat password")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Create an account" }));
    await fill("new@example.com", "long enough");
    const repeat = screen.getByLabelText("Repeat password");
    await userEvent.type(repeat, "x");
    // Before the form is sent.
    expect(screen.getByText("The two passwords are different.")).toBeTruthy();
    await submit("Create account");
    expect(screen.getByText("The two passwords are different.")).toBeTruthy();
    expect(repeat.getAttribute("aria-invalid")).toBe("true");
    expect(signInWithFirebase).not.toHaveBeenCalled();
    await expectAccessible();
    // Still shown with only the last letter missing.
    await userEvent.type(repeat, "{Backspace}{Backspace}");
    expect(screen.getByText("The two passwords are different.")).toBeTruthy();
    expect(signInWithFirebase).not.toHaveBeenCalled();
    await userEvent.type(repeat, "h");
    expect(screen.queryByText("The two passwords are different.")).toBeNull();
    await submit("Create account");
    await waitFor(() => expect(createUserWithEmailAndPassword).toHaveBeenCalled());
    expect(screen.queryByText("The two passwords are different.")).toBeNull();
  });

  it("says an email is taken on sign-up", async () => {
    vi.mocked(signInWithFirebase).mockRejectedValue({ code: "auth/email-already-in-use" });
    render(<EmailSignInForm />);
    await userEvent.click(screen.getByRole("button", { name: "Create an account" }));
    await fill("taken@example.com", "long enough");
    await submit("Create account");
    expect(await screen.findByText("An account with this email already exists. Sign in instead.")).toBeTruthy();
  });

  it("sends a reset link, with no password field", async () => {
    render(<EmailSignInForm />);
    await userEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect(screen.queryByLabelText("Password")).toBeNull();
    await fill("reader@example.com");
    await submit("Send reset link");
    expect((await screen.findByRole("status")).textContent).toMatch(/If there's an account for that email/);
    expect(sendPasswordResetEmail).toHaveBeenCalledWith({ name: "auth" }, "reader@example.com");
    await expectAccessible();
  });

  it("reports a reset as sent for an unknown email too", async () => {
    vi.mocked(sendPasswordResetEmail).mockRejectedValue({ code: "auth/user-not-found" });
    render(<EmailSignInForm />);
    await userEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    await fill("nobody@example.com");
    await submit("Send reset link");
    expect((await screen.findByRole("status")).textContent).toMatch(/If there's an account/);
  });

  it("says when a reset email couldn't be sent", async () => {
    vi.mocked(sendPasswordResetEmail).mockRejectedValue({ code: "auth/internal-error" });
    render(<EmailSignInForm />);
    await userEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
    await fill("reader@example.com");
    await submit("Send reset link");
    expect(await screen.findByText("Couldn't send the reset email. Please try again.")).toBeTruthy();
  });

  it("clears the message when switching back to sign-in", async () => {
    vi.mocked(signInWithFirebase).mockRejectedValue({ code: "auth/invalid-credential" });
    render(<EmailSignInForm />);
    await fill("reader@example.com", "password1");
    await submit("Sign in");
    await screen.findByText("Wrong email or password.");
    await userEvent.click(screen.getByRole("button", { name: "Create an account" }));
    expect(screen.queryByText("Wrong email or password.")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("button", { name: "Forgot password?" })).toBeTruthy();
  });
});
