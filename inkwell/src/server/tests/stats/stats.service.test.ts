import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReadOutcome } from "@/generated/prisma/enums";
import * as statsModel from "@/server/stats/stats.model";
import { listCurrentlyReading } from "@/server/stats/stats.service";

vi.mock("@/server/stats/stats.model");
const model = vi.mocked(statsModel);

type Row = Awaited<ReturnType<typeof statsModel.listReadingBooks>>[number];
type Read = Row["readThroughs"][number];

const read = (fields: Partial<Read>): Read => ({
  outcome: null,
  startedAt: null,
  endedAt: null,
  createdAt: new Date("2026-01-01"),
  ...fields,
});
const row = (id: string, fields: Partial<Row> = {}): Row => ({
  id,
  addedAt: new Date("2026-01-01"),
  authors: [],
  coverUrl: null,
  book: { title: `Title ${id}`, authors: ["Catalog Author"], coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg" },
  readThroughs: [],
  ...fields,
});

beforeEach(() => vi.clearAllMocks());

describe("listCurrentlyReading", () => {
  it("orders by the current read's start, not an earlier read's", async () => {
    model.listReadingBooks.mockResolvedValue([
      row("reread", {
        readThroughs: [
          read({ outcome: ReadOutcome.FINISHED, startedAt: new Date("2026-10-01"), endedAt: new Date("2026-10-20") }),
          read({ startedAt: new Date("2026-02-01") }),
        ],
      }),
      row("recent", { readThroughs: [read({ startedAt: new Date("2026-06-01") })] }),
      row("undated", { addedAt: new Date("2026-11-01"), readThroughs: [read({})] }),
    ]);
    const { books, total } = await listCurrentlyReading("user-1");
    expect(model.listReadingBooks).toHaveBeenCalledWith("user-1");
    expect(books.map(({ id }) => id)).toEqual(["recent", "reread", "undated"]);
    expect(total).toBe(3);
  });

  it("shows the reader's details over the catalog's", async () => {
    model.listReadingBooks.mockResolvedValue([
      row("mine", { authors: ["My Author"], coverUrl: "https://example.com/c.jpg" }),
      row("catalog"),
    ]);
    const { books } = await listCurrentlyReading("user-1");
    expect(books.find(({ id }) => id === "mine")).toMatchObject({
      title: "Title mine",
      authors: ["My Author"],
      coverUrl: "https://example.com/c.jpg",
    });
    expect(books.find(({ id }) => id === "catalog")).toMatchObject({
      authors: ["Catalog Author"],
      coverUrl: "https://covers.openlibrary.org/b/id/1-M.jpg",
    });
  });

  it("shows at most six, counting them all", async () => {
    model.listReadingBooks.mockResolvedValue(Array.from({ length: 8 }, (_, index) => row(`b${index}`)));
    const { books, total } = await listCurrentlyReading("user-1");
    expect(books).toHaveLength(6);
    expect(total).toBe(8);
  });
});
