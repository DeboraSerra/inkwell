import { describe, expect, it } from "vitest";
import { isAuthorsName, publisherKey, shownPublisher, tidyPublisher } from "@/server/books/publisher.rules";

describe("publisherKey", () => {
  it.each([
    ["Penguin", "Penguin Books Ltd", "Penguin Publishing Group", "PENGUIN BOOKS, LIMITED"],
    ["Bloomsbury", "Bloomsbury Publishing", "Bloomsbury Publishing USA", "Bloomsbury Publishing Plc"],
    ["Scholastic", "Scholastic, Incorporated", "Scholastic Inc."],
    ["HarperCollins Publishers", "HarperCollins New Zealand", "Harper Collins"],
    ["Henry Holt and Company (BYR)", "Holt & Company, Henry", "Henry Holt & Co."],
    ["G. P. Putnam's Sons", "G. P. Putnam’s sons", "G.P. Putnam's Sons"],
    ["Rocco", "Editora Rocco", "Rocco Ltda."],
    ["Edições Ática", "Atica"],
    ["Sphere", "Sphere an imprint of Little, Brown Book Group Limited"],
  ])("joins the spellings of %s", (...names) => {
    expect(new Set(names.map(publisherKey)).size).toBe(1);
  });

  it.each([
    ["Penguin", "Penguin Classics"],
    ["Penguin Random House", "Random House"],
    ["Random House", "Random House Worlds"],
    ["Little, Brown and Company", "Brown Books"],
    ["Sphere", "Little, Brown Book Group"],
    ["Vintage", "Avon Books"],
  ])("keeps %s and %s apart", (a, b) => {
    expect(publisherKey(a)).not.toBe(publisherKey(b));
  });

  it("never leaves a name with nothing", () => {
    for (const name of ["The Publishing Company", "Books", "Press", "Ltd", "(BYR)", "角川書店", "!!!"]) expect(publisherKey(name), name).toBeDefined();
    expect(publisherKey("角川書店")).toBe("角川書店");
    expect(publisherKey("The Press")).not.toBe("");
  });
});

it.each([
  ["Scholastic, Incorporated", "Scholastic"],
  ["Holt & Company, Henry", "Henry Holt & Company"],
  ["Little, Brown Book Group Limited", "Little, Brown Book Group"],
  ["Sphere an imprint of Little, Brown Book Group Limited", "Sphere"],
  ["Penguin", "Penguin"],
  ["(BYR)", "(BYR)"],
])("tidies %s", (name, tidied) => {
  expect(tidyPublisher(name)).toBe(tidied);
});

it("shows the reader's publisher, then the edition's, then a likely one", () => {
  const book = { publisher: "Tor", guessedPublisher: "Orbit", authors: ["Mia Gold"] };
  expect(shownPublisher("Mine", book)).toBe("Mine");
  expect(shownPublisher(null, book)).toBe("Tor");
  expect(shownPublisher(null, { ...book, publisher: "" })).toBe("Orbit");
  expect(shownPublisher(null, { ...book, publisher: null, guessedPublisher: null })).toBeNull();
});

it.each([
  ["Roxie Noir", ["Roxie Noir"], true],
  ["Roxie Noir Publishing", ["Someone Else", "Roxie Noir"], true],
  ["Lila Monroe Books", ["Lila Monroe"], true],
  ["Frame, Mary", ["Mary Frame"], true],
  ["J.K. Rowling", ["J. K. Rowling"], true],
  ["Gold Press", ["Mia Gold"], false],
  ["Orbit", [], false],
])("knows if %s is the author of %j: %s", (publisher, authors, expected) => {
  expect(isAuthorsName(publisher, authors)).toBe(expected);
});

it("never shows the author as the publisher, unless the reader wrote it", () => {
  const book = { publisher: "Mia Gold", guessedPublisher: "Orbit", authors: ["Mia Gold"] };
  expect(shownPublisher(null, book)).toBe("Orbit");
  expect(shownPublisher(null, { ...book, guessedPublisher: null })).toBeNull();
  expect(shownPublisher("Mia Gold", book)).toBe("Mia Gold");
});
