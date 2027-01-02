import { beforeEach, describe, expect, it, vi } from "vitest";

const user = { upsert: vi.fn(), findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn() };
vi.mock("@/server/db", () => ({ prisma: { user } }));

const model = await import("@/server/auth/user.model");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("upsertUser", () => {
  it("creates or updates the user by their own id", async () => {
    await model.upsertUser({ id: "user-1", email: "reader@example.com", name: "Reader", photoUrl: "p.png" });
    expect(user.upsert).toHaveBeenCalledWith({
      where: { id: "user-1" },
      create: { id: "user-1", email: "reader@example.com", name: "Reader", photoUrl: "p.png" },
      update: { email: "reader@example.com" },
    });
  });

  it("stores a name and birthday only when the user is created", async () => {
    const birthDate = new Date(Date.UTC(1990, 11, 10));
    await model.upsertUser({ id: "user-1", email: "reader@example.com", name: "Ada", birthDate });
    const { create, update } = user.upsert.mock.calls[0][0];
    expect(create).toMatchObject({ name: "Ada", birthDate });
    expect(update).toEqual({ email: "reader@example.com" });
  });
});

describe("refreshPhoto", () => {
  it("only touches the user's own photo, and not one they changed", async () => {
    await model.refreshPhoto("user-1", "new.png");
    expect(user.updateMany).toHaveBeenCalledWith({
      where: { id: "user-1", photoEdited: false },
      data: { photoUrl: "new.png" },
    });
  });
});

describe("setTimeZone", () => {
  it("changes only the user with that id", async () => {
    await model.setTimeZone("user-1", "Europe/Lisbon");
    expect(user.update).toHaveBeenCalledWith({ where: { id: "user-1" }, data: { timeZone: "Europe/Lisbon" } });
  });
});

describe("updateProfile", () => {
  it("changes only the user with that id", async () => {
    await model.updateProfile("user-1", { name: "Ada" });
    expect(user.update).toHaveBeenCalledWith({ where: { id: "user-1" }, data: { name: "Ada" } });
  });
});

describe("setHiddenSections", () => {
  it("changes only the user with that id", async () => {
    await model.setHiddenSections("user-1", ["goals"]);
    expect(user.update).toHaveBeenCalledWith({ where: { id: "user-1" }, data: { hiddenSections: ["goals"] } });
  });
});

describe("setHiddenJournalSections", () => {
  it("changes only the user with that id", async () => {
    await model.setHiddenJournalSections("user-1", ["mosaic"]);
    expect(user.update).toHaveBeenCalledWith({ where: { id: "user-1" }, data: { hiddenJournalSections: ["mosaic"] } });
  });
});

describe("findUserById", () => {
  it("looks the user up by id", async () => {
    await model.findUserById("user-1");
    expect(user.findUnique).toHaveBeenCalledWith({ where: { id: "user-1" } });
  });
});
