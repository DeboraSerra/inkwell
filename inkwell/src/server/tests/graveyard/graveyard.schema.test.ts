import { expect, it } from "vitest";
import { parseEpitaph } from "@/server/graveyard/graveyard.schema";

const READ = "3f2b8c1e-5a4d-4e6f-8b7a-9c0d1e2f3a4b";

it("keeps an epitaph on one line, as it was typed", () => {
  expect(parseEpitaph(READ, "  Not\n today ")).toEqual({ epitaph: { readId: READ, text: "Not today" } });
  expect(parseEpitaph(READ, "<b>Bored</b> & done").epitaph?.text).toBe("<b>Bored</b> & done");
});

it.each(["", " \n "])("has none for %j", (text) => {
  expect(parseEpitaph(READ, text)).toEqual({ epitaph: { readId: READ, text: null } });
});

it("takes 60 characters and no more", () => {
  expect(parseEpitaph(READ, "a".repeat(60)).epitaph?.text).toHaveLength(60);
  expect(parseEpitaph(READ, "a".repeat(61))).toEqual({ error: "Use at most 60 characters." });
});

it.each([["r1", "Hi"], [null, "Hi"], [READ, null], [READ, "a".repeat(2001)]])("refuses %j with %j", (readId, text) => {
  expect(parseEpitaph(readId, text).error).toContain("couldn't be read");
});
