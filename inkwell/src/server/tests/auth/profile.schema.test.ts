import { describe, expect, it } from "vitest";
import { parseProfile } from "@/server/auth/profile.schema";

const NOW = new Date("2026-12-27T12:00:00Z");
const parse = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.append(name, value);
  return parseProfile(data, NOW);
};
const born = (birthDay: string, birthMonth: string, birthYear: string) => parse({ birthDay, birthMonth, birthYear });

describe("parseProfile", () => {
  it("reads and trims every field", () => {
    const fields = { name: "  Ada ", photoUrl: " https://example.com/a.png ", timeZone: "Europe/Lisbon" };
    expect(parse({ ...fields, birthDay: "10", birthMonth: "12", birthYear: "1990" })).toEqual({
      changes: {
        name: "Ada",
        photoUrl: "https://example.com/a.png",
        timeZone: "Europe/Lisbon",
        birthDate: new Date("1990-12-10T00:00:00Z"),
      },
    });
  });

  it("clears blank fields", () => {
    expect(parse({ name: "  ", photoUrl: "", timeZone: "", birthDay: "", birthMonth: "", birthYear: "" })).toEqual({
      changes: { name: null, photoUrl: null, timeZone: null, birthDate: null },
    });
  });

  it("leaves out what wasn't sent, and never reads the email or another field", () => {
    expect(parse({ name: "Ada", email: "other@example.com", id: "user-2", photoEdited: "true" })).toEqual({
      changes: { name: "Ada" },
    });
  });

  it("takes a name of 80 characters and no more", () => {
    expect(parse({ name: "x".repeat(80) }).changes).toBeTruthy();
    expect(parse({ name: "x".repeat(81) }).errors).toHaveProperty("name");
  });

  it.each([
    "http://example.com/a.png",
    "javascript:alert(1)",
    "data:image/png;base64,AAAA",
    "example.com/a.png",
    "https://user:pass@example.com/a.png",
    `https://example.com/${"x".repeat(2048)}`,
  ])("refuses the photo address %.40s", (photoUrl) => {
    const { changes, errors } = parse({ photoUrl });
    expect(changes).toBeUndefined();
    expect(errors).toHaveProperty("photoUrl");
  });

  it("refuses an unknown timezone", () => {
    expect(parse({ timeZone: "Mars/Olympus" }).errors).toHaveProperty("timeZone");
  });

  it("takes ages from 13 to 120", () => {
    expect(born("27", "12", "2013").changes).toBeTruthy();
    expect(born("28", "12", "2013").errors).toHaveProperty("birthDate");
    expect(born("28", "12", "1905").changes).toBeTruthy();
    expect(born("27", "12", "1905").errors).toHaveProperty("birthDate");
  });

  it.each([
    ["a year alone", "", "", "1990"],
    ["a month and year", "", "5", "1990"],
    ["a day that isn't in the month", "31", "2", "1990"],
    ["a future date", "1", "1", "2030"],
  ])("refuses %s as a birth date", (_label, day, month, year) => {
    expect(born(day, month, year).errors).toHaveProperty("birthDate");
  });

  it("changes nothing when any field is bad", () => {
    const { changes, errors } = parse({ name: "Ada", photoUrl: "nope", timeZone: "nope" });
    expect(changes).toBeUndefined();
    expect(Object.keys(errors ?? {})).toEqual(["photoUrl", "timeZone"]);
  });
});
