import { beforeEach, describe, expect, it, vi } from "vitest";
import { revalidatePath } from "next/cache";
import { clearSessionCookie, requireUser, setSessionCookie } from "@/server/auth/auth.guard";
import * as authService from "@/server/auth/auth.service";
import { NotFoundError, UnauthorizedError, ValidationError } from "@/server/errors";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
// The real redirect throws to end the action; so does this one.
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect ${path}`);
  }),
}));
vi.mock("@/server/auth/auth.guard");
vi.mock("@/server/auth/auth.service");

const { createApiToken, renewSession, revokeApiToken, saveTimeZone, signIn, signOut, updateProfile } = await import("@/server/auth/auth.controller");
const service = vi.mocked(authService);

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.append(name, value);
  return data;
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
  service.createSession.mockResolvedValue("session-cookie");
});

describe("signIn", () => {
  it("sets the session cookie and redirects to the next page", async () => {
    await expect(signIn("id-token", "/books/shelves?shelf=tbr")).rejects.toThrow("redirect /books/shelves?shelf=tbr");
    expect(service.createSession).toHaveBeenCalledWith("id-token", undefined);
    expect(setSessionCookie).toHaveBeenCalledWith("session-cookie");
  });

  it("passes on a new account's name and birthday, and nothing else sent with them", async () => {
    const details = form({
      name: " Ada ",
      birthDay: "10",
      birthMonth: "12",
      birthYear: "1990",
      photoUrl: "https://example.com/a.png",
      email: "other@example.com",
    });
    await expect(signIn("id-token", "/", details)).rejects.toThrow("redirect /");
    expect(service.createSession).toHaveBeenCalledWith("id-token", {
      name: "Ada",
      birthDate: new Date(Date.UTC(1990, 11, 10)),
    });
  });

  it.each([
    ["a bad birthday", form({ name: "Ada", birthDay: "", birthMonth: "", birthYear: "1990" })],
    ["something that isn't a form", { name: "Ada" } as never],
  ])("still signs in with %s, leaving the details out", async (_label, details) => {
    await expect(signIn("id-token", "/", details)).rejects.toThrow("redirect /");
    expect(service.createSession).toHaveBeenCalledWith("id-token", undefined);
  });

  it.each([
    ["no next page", undefined],
    ["an absolute URL", "https://evil.example/phish"],
    ["a protocol-relative URL", "//evil.example"],
    ["a path without a leading slash", "books"],
    ["a non-string", 42 as never],
  ])("redirects home for %s", async (_label, next) => {
    await expect(signIn("id-token", next)).rejects.toThrow(/^redirect \/$/);
  });

  it.each([
    ["a non-string token", 123 as never],
    ["an oversized token", "x".repeat(4097)],
  ])("refuses %s before touching Firebase", async (_label, token) => {
    await expect(signIn(token)).resolves.toEqual({ error: "Invalid sign-in request." });
    expect(service.createSession).not.toHaveBeenCalled();
  });

  it("returns a message and sets no cookie when the session can't be created", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    service.createSession.mockRejectedValue(new UnauthorizedError("Recent sign-in required"));
    await expect(signIn("id-token", "/settings")).resolves.toEqual({
      error: "Couldn't sign you in. Please try again.",
    });
    expect(setSessionCookie).not.toHaveBeenCalled();
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });
});

describe("signOut", () => {
  it("clears the cookie and redirects to the home page", async () => {
    await expect(signOut()).rejects.toThrow(/^redirect \/$/);
    expect(clearSessionCookie).toHaveBeenCalled();
  });
});

describe("renewSession", () => {
  it("gives this device a new session, without leaving the page", async () => {
    await expect(renewSession("id-token")).resolves.toEqual({});
    expect(service.createSession).toHaveBeenCalledWith("id-token");
    expect(setSessionCookie).toHaveBeenCalledWith("session-cookie");
  });

  it.each([
    ["a non-string token", 123 as never],
    ["an oversized token", "x".repeat(4097)],
  ])("refuses %s before touching Firebase", async (_label, token) => {
    await expect(renewSession(token)).resolves.toEqual({ error: "Invalid sign-in request." });
    expect(service.createSession).not.toHaveBeenCalled();
  });

  it("sets no cookie when Firebase refuses the token", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    service.createSession.mockRejectedValue(new UnauthorizedError("Recent sign-in required"));
    await expect(renewSession("id-token")).resolves.toEqual({ error: "Couldn't sign you in. Please try again." });
    expect(setSessionCookie).not.toHaveBeenCalled();
    logged.mockRestore();
  });
});

describe("createApiToken", () => {
  it("creates a token for the signed-in user and returns it once", async () => {
    service.createApiToken.mockResolvedValue("ink_secret");
    await expect(createApiToken({}, form({ name: "Laptop", userId: "someone-else" }))).resolves.toEqual({
      token: "ink_secret",
    });
    expect(service.createApiToken).toHaveBeenCalledWith("user-1", "Laptop");
    expect(revalidatePath).toHaveBeenCalledWith("/settings");
  });

  it("passes an empty name when the field is missing", async () => {
    service.createApiToken.mockRejectedValue(new ValidationError("Give the token a name."));
    await expect(createApiToken({}, form({}))).resolves.toEqual({ error: "Give the token a name." });
    expect(service.createApiToken).toHaveBeenCalledWith("user-1", "");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rethrows unexpected errors", async () => {
    service.createApiToken.mockRejectedValue(new Error("db down"));
    await expect(createApiToken({}, form({ name: "Laptop" }))).rejects.toThrow("db down");
  });

  it("requires a signed-in user", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect /login"));
    await expect(createApiToken({}, form({ name: "Laptop" }))).rejects.toThrow("redirect /login");
    expect(service.createApiToken).not.toHaveBeenCalled();
  });
});

describe("revokeApiToken", () => {
  it("revokes the token for the signed-in user", async () => {
    await revokeApiToken(form({ tokenId: "tok-1", userId: "someone-else" }));
    expect(service.revokeApiToken).toHaveBeenCalledWith("user-1", "tok-1");
    expect(revalidatePath).toHaveBeenCalledWith("/settings");
  });

  it("does nothing without a token id", async () => {
    await revokeApiToken(form({}));
    expect(service.revokeApiToken).not.toHaveBeenCalled();
  });

  it("requires a signed-in user", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect /login"));
    await expect(revokeApiToken(form({ tokenId: "tok-1" }))).rejects.toThrow("redirect /login");
    expect(service.revokeApiToken).not.toHaveBeenCalled();
  });
});

describe("updateProfile", () => {
  it("saves the signed-in reader's changes and refreshes the sidebar", async () => {
    await expect(updateProfile({}, form({ name: " Ada ", email: "other@example.com" }))).resolves.toEqual({ saved: true });
    expect(service.updateProfile).toHaveBeenCalledWith("user-1", { name: "Ada" });
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("returns each bad field's message and saves nothing", async () => {
    const state = await updateProfile({}, form({ name: "Ada", photoUrl: "http://example.com/a.png" }));
    expect(state.errors).toHaveProperty("photoUrl");
    expect(service.updateProfile).not.toHaveBeenCalled();
  });

  it("shows a domain error, and rethrows anything else", async () => {
    service.updateProfile.mockRejectedValueOnce(new NotFoundError("Account not found"));
    await expect(updateProfile({}, form({ name: "Ada" }))).resolves.toEqual({ error: "Account not found" });
    service.updateProfile.mockRejectedValueOnce(new Error("database down"));
    await expect(updateProfile({}, form({ name: "Ada" }))).rejects.toThrow("database down");
  });

  it("refuses anyone signed out", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect /login"));
    await expect(updateProfile({}, form({ name: "Ada" }))).rejects.toThrow("redirect /login");
    expect(service.updateProfile).not.toHaveBeenCalled();
  });
});

describe("saveTimeZone", () => {
  it("stores the browser's timezone for the signed-in reader", async () => {
    await saveTimeZone("Europe/Lisbon");
    expect(service.saveTimeZone).toHaveBeenCalledWith("user-1", "Europe/Lisbon");
    expect(revalidatePath).toHaveBeenCalledWith("/", "layout");
  });

  it("does nothing when it's the one stored", async () => {
    vi.mocked(requireUser).mockResolvedValue({ id: "user-1", timeZone: "Europe/Lisbon" } as never);
    await saveTimeZone("Europe/Lisbon");
    expect(service.saveTimeZone).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([["an unknown one", "Mars/Olympus"], ["an empty one", ""], ["something else", { zone: 1 }]])("ignores %s", async (_label, value) => {
    await saveTimeZone(value);
    expect(service.saveTimeZone).not.toHaveBeenCalled();
  });

  it("refuses anyone signed out", async () => {
    vi.mocked(requireUser).mockRejectedValue(new Error("redirect /login"));
    await expect(saveTimeZone("Europe/Lisbon")).rejects.toThrow("redirect /login");
    expect(service.saveTimeZone).not.toHaveBeenCalled();
  });
});
