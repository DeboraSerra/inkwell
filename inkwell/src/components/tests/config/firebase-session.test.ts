import { changePassword, signInWithFirebase } from "@/config/firebase-session";
import { renewSession, signIn } from "@/server/auth/auth.controller";
import { signInWithEmailAndPassword, signOut, updatePassword } from "firebase/auth";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/config/firebase", () => ({ auth: { name: "auth" } }));
vi.mock("@/server/auth/auth.controller", () => ({ renewSession: vi.fn(), signIn: vi.fn() }));
vi.mock("firebase/auth", () => ({
  inMemoryPersistence: "memory",
  setPersistence: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  updatePassword: vi.fn(),
}));

const user = { getIdToken: async () => "id-token" };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(signInWithEmailAndPassword).mockResolvedValue({ user } as never);
  vi.mocked(renewSession).mockResolvedValue({});
});

describe("signInWithFirebase", () => {
  it("swaps the sign-in for a session, keeping none in the browser", async () => {
    const details = new FormData();
    await signInWithFirebase(async () => ({ user }) as never, "/settings", details);
    expect(signOut).toHaveBeenCalled();
    expect(signIn).toHaveBeenCalledWith("id-token", "/settings", details);
  });
});

describe("changePassword", () => {
  it("proves the current password, sets the new one, then signs this device in with it", async () => {
    await expect(changePassword("ada@example.com", "old password", "new password")).resolves.toBe(true);
    expect(vi.mocked(signInWithEmailAndPassword).mock.calls.map(([, , password]) => password)).toEqual(["old password", "new password"]);
    expect(updatePassword).toHaveBeenCalledWith(user, "new password");
    expect(renewSession).toHaveBeenCalledWith("id-token");
    expect(signOut).toHaveBeenCalled();
  });

  it("changes nothing when the current password is wrong", async () => {
    vi.mocked(signInWithEmailAndPassword).mockRejectedValue({ code: "auth/invalid-credential" });
    await expect(changePassword("ada@example.com", "wrong", "new password")).rejects.toEqual({ code: "auth/invalid-credential" });
    expect(updatePassword).not.toHaveBeenCalled();
  });

  it.each([
    ["the server refuses the session", () => vi.mocked(renewSession).mockResolvedValue({ error: "No" })],
    ["signing in again fails", () => vi.mocked(signInWithEmailAndPassword).mockResolvedValueOnce({ user } as never).mockRejectedValueOnce(new Error("offline"))],
  ])("says this device is signed out when %s", async (_label, fail) => {
    fail();
    await expect(changePassword("ada@example.com", "old password", "new password")).resolves.toBe(false);
    expect(updatePassword).toHaveBeenCalled();
    expect(signOut).toHaveBeenCalled();
  });

  it("keeps no sign-in in the browser when the new one is refused", async () => {
    vi.mocked(updatePassword).mockRejectedValue({ code: "auth/weak-password" });
    await expect(changePassword("ada@example.com", "old password", "new password")).rejects.toEqual({ code: "auth/weak-password" });
    expect(signOut).toHaveBeenCalled();
  });
});
