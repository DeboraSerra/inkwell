import { expect, it, vi } from "vitest";
import { findPublicBooks, listPublicBookTitles } from "@/server/books/public-book.model";
import { getPublicBooks } from "@/server/books/public-books.service";

vi.mock("@/server/books/public-book.model");

const book = (id: string, title = id) => ({ id, title, authors: ["Ann"], coverUrl: "https://a.test/a.jpg", pageCount: null });

it("picks some at random, each once, with titles that fit a spine", async () => {
  vi.mocked(listPublicBookTitles).mockResolvedValue(Array.from({ length: 100 }, (_, index) => ({ id: `${index}`, title: `Book ${index}` })));
  vi.mocked(findPublicBooks).mockImplementation((async (ids: string[]) => ids.map((id) => book(id, "Fourth Wing (The Empyrean Book 1)")).reverse()) as never);
  const books = await getPublicBooks();
  expect(new Set(books.map(({ id }) => id)).size).toBe(56);
  expect(books[0].title).toBe("Fourth Wing");
  expect(books.map(({ id }) => id)).toEqual(vi.mocked(findPublicBooks).mock.calls[0][0]);
});

it("takes what there is, without one that stopped being public meanwhile", async () => {
  vi.mocked(listPublicBookTitles).mockResolvedValue([book("a"), book("b")]);
  vi.mocked(findPublicBooks).mockResolvedValue([book("a")]);
  expect((await getPublicBooks()).map(({ id }) => id)).toEqual(["a"]);
});

it("shows a book once, whatever editions the catalog has", async () => {
  vi.mocked(listPublicBookTitles).mockResolvedValue([book("a", "The Chemist"), book("b", "The Chemist: A Novel"), book("c", "Dune")]);
  vi.mocked(findPublicBooks).mockImplementation((async (ids: string[]) => ids.map((id) => book(id))) as never);
  expect(await getPublicBooks()).toHaveLength(2);
});
