import { beforeEach, describe, expect, it, vi } from "vitest";
import * as librarianModel from "@/server/librarian/librarian.model";
import { countTbr, pickAnyBook } from "@/server/librarian/librarian.service";
import { getBookDetails } from "@/server/library/library.service";

vi.mock("@/server/librarian/librarian.model");
vi.mock("@/server/library/library.service", () => ({ getBookDetails: vi.fn() }));
const model = vi.mocked(librarianModel);

const shown = {
  id: "b",
  title: "Emma",
  authors: ["Jane Austen"],
  coverUrl: null,
  formats: ["EBOOK"],
  genre: "Romance",
  trope: null,
  pageCount: null,
  audioMinutes: null,
  lengthCategory: "MEDIUM",
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getBookDetails).mockResolvedValue({ ...shown, description: "Not sent", tags: ["regency"] } as never);
});

describe("librarian.service", () => {
  it("counts the reader's TBR", async () => {
    model.countTbr.mockResolvedValue(206);
    await expect(countTbr("user-1")).resolves.toBe(206);
    expect(model.countTbr).toHaveBeenCalledWith("user-1");
  });

  it("picks a book of the reader's TBR, with only what the page shows", async () => {
    model.listTbrIds.mockResolvedValue([{ id: "a" }, { id: "b" }]);
    await expect(pickAnyBook("user-1", ["a"])).resolves.toEqual({ book: shown, startedOver: false });
    expect(model.listTbrIds).toHaveBeenCalledWith("user-1");
    expect(getBookDetails).toHaveBeenCalledWith("user-1", "b");
  });

  it("gives no book when the TBR is empty", async () => {
    model.listTbrIds.mockResolvedValue([]);
    await expect(pickAnyBook("user-1", [])).resolves.toEqual({});
    expect(getBookDetails).not.toHaveBeenCalled();
  });
});
