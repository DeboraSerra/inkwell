import { describe, expect, it } from "vitest";
import { ageOn, isTimeZone } from "@/server/auth/profile.rules";

const day = (text: string) => new Date(`${text}T00:00:00Z`);

describe("ageOn", () => {
  it.each([
    ["the day before a birthday", "1990-06-15", "2026-06-14", 35],
    ["on the birthday", "1990-06-15", "2026-06-15", 36],
    ["an earlier month with a later day", "1990-06-15", "2026-05-20", 35],
    ["born on 29 February, on the 28th", "2000-02-29", "2026-02-28", 25],
    ["born on 29 February, on 1 March", "2000-02-29", "2026-03-01", 26],
  ])("counts whole years: %s", (_label, born, today, age) => {
    expect(ageOn(day(born), day(today))).toBe(age);
  });
});

describe("isTimeZone", () => {
  it.each(["Europe/Lisbon", "America/Sao_Paulo", "UTC"])("takes %s", (name) => {
    expect(isTimeZone(name)).toBe(true);
  });

  it.each(["", "+05:00", "Mars/Olympus", "<script>"])("refuses %j", (name) => {
    expect(isTimeZone(name)).toBe(false);
  });
});
