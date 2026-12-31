import { beforeEach, expect, it, vi } from "vitest";
import * as bookModel from "@/server/books/book.model";
import { findPublisherByIsbn, findPublisherByTitle } from "@/server/metadata/metadata.service";

vi.mock("@/server/books/book.model");
vi.mock("@/server/metadata/metadata.service");

const { fillMissingPublishers } = await import("@/server/books/publisher.service");
const model = vi.mocked(bookModel);
const book = (id: string, isbn13: string | null = null) => ({ id, title: "Dune", authors: ["Frank Herbert"], dedupeKey: "dune|herbert", isbn13, language: null });
const now = Date.parse("2026-12-31T04:00:00Z");

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

it("saves an ISBN's publisher as the book's, and one found by title only as likely", async () => {
  model.listBooksWithoutPublisher.mockResolvedValue([book("a", "1"), book("b", "2"), book("c")]);
  vi.mocked(findPublisherByIsbn).mockResolvedValueOnce("Ace").mockResolvedValueOnce(undefined);
  vi.mocked(findPublisherByTitle).mockResolvedValueOnce("Orbit").mockResolvedValueOnce(undefined);
  await expect(fillMissingPublishers(now)).resolves.toEqual({ checked: 3, found: 2 });
  const at = new Date(now);
  expect(model.savePublisherCheck.mock.calls).toEqual([
    ["a", { publisher: "Ace" }, at],
    ["b", { guessedPublisher: "Orbit" }, at],
    ["c", { guessedPublisher: undefined }, at],
  ]);
  expect(findPublisherByIsbn).toHaveBeenCalledTimes(2);
  expect(model.listBooksWithoutPublisher).toHaveBeenCalledWith(new Date("2026-12-01T04:00:00Z"), 40);
});

it("goes on after a book that fails", async () => {
  model.listBooksWithoutPublisher.mockResolvedValue([book("a", "1"), book("b", "2")]);
  vi.mocked(findPublisherByIsbn).mockRejectedValueOnce(new Error("bug")).mockResolvedValueOnce("Ace");
  await expect(fillMissingPublishers(now)).resolves.toEqual({ checked: 2, found: 1 });
});
