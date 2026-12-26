import { describe, expect, it } from "vitest";
import { parseMonth } from "@/server/stats/stats.schema";

const now = new Date("2026-12-26T12:00:00Z");

describe("parseMonth", () => {
  it.each(["2026-12", "2026-01", "1900-01"])("reads %s", (month) => {
    expect(parseMonth(month, now).dates?.month).toBe(month);
  });

  it.each([undefined, null, 5, "", "2026", "2026-13", "2026-00", "2026-1", "2026-12-01", "1899-12", "2027-01", "x".repeat(99)])(
    "refuses %j",
    (month) => {
      expect(parseMonth(month, now)).toEqual({ error: "That month isn't valid." });
    },
  );

  it("takes next month on this one's last day, when a reader ahead of the server is in it", () => {
    expect(parseMonth("2027-01", new Date("2026-12-31T12:00:00Z")).dates?.month).toBe("2027-01");
  });
});
