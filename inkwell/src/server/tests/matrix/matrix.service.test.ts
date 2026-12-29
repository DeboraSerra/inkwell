import { beforeEach, expect, it, vi } from "vitest";
import { ValidationError } from "@/server/errors";
import { getMonthFavorites } from "@/server/favorites/favorites.service";
import * as model from "@/server/matrix/matrix-choice.model";
import { chooseBook, getMatrix } from "@/server/matrix/matrix.service";

vi.mock("@/server/matrix/matrix-choice.model");
vi.mock("@/server/favorites/favorites.service");

const book = (readId: string) => ({ readId, id: `book-${readId}`, title: readId, coverUrl: null });
const FAVORITES = [
  { month: 1, pick: book("r1"), books: [book("r1"), book("other")] },
  { month: 2, pick: null, books: [book("r2")] },
  { month: 3, pick: book("r3"), books: [book("r3")] },
];

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getMonthFavorites).mockResolvedValue(FAVORITES);
  vi.mocked(model.listMatrixChoices).mockResolvedValue([{ firstReadId: "r1", secondReadId: "r3", isFirstLiked: false }]);
});

it("is made of the months with a book, and this reader's choices between them", async () => {
  expect(await getMatrix("user-1", FAVORITES)).toEqual({
    books: [{ month: 1, book: book("r1") }, { month: 3, book: book("r3") }],
    choices: [{ pair: [1, 3], winner: 3 }],
    places: [{ month: 3, wins: 1, place: 1 }, { month: 1, wins: 0, place: 2 }],
  });
  expect(model.listMatrixChoices).toHaveBeenCalledWith("user-1", ["r1", "r3"]);
});

it("chooses a book, and changes it", async () => {
  await chooseBook("user-1", 2026, "r3", "r1");
  await chooseBook("user-1", 2026, "r1", "r3");
  expect(getMonthFavorites).toHaveBeenCalledWith("user-1", 2026);
  expect(vi.mocked(model.saveMatrixChoice).mock.calls).toEqual([
    ["user-1", { firstReadId: "r1", secondReadId: "r3", isFirstLiked: false }],
    ["user-1", { firstReadId: "r1", secondReadId: "r3", isFirstLiked: true }],
  ]);
});

it("refuses books that aren't their month's, another reader's or year's, and one against itself", async () => {
  for (const [liked, other] of [["other", "r3"], ["r1", "r2"], ["r1", "someone-else"], ["r1", "r1"]]) {
    await expect(chooseBook("user-1", 2026, liked, other)).rejects.toThrow(ValidationError);
  }
  expect(model.saveMatrixChoice).not.toHaveBeenCalled();
});
