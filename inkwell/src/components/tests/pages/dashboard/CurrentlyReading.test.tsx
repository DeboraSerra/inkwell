import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CurrentlyReading } from "@/components/pages/dashboard/CurrentlyReading";
import { requireUser } from "@/server/auth/auth.guard";
import { listCurrentlyReading } from "@/server/stats/stats.service";
import type { ReadingNowBook } from "@/types/stats.type";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/stats/stats.service", () => ({ listCurrentlyReading: vi.fn() }));

const book = (id: string, fields: Partial<ReadingNowBook> = {}): ReadingNowBook => ({
  id,
  title: `Title ${id}`,
  authors: [],
  coverUrl: null,
  ...fields,
});

// A Server Component: awaited, then rendered.
const show = async () => render(await CurrentlyReading());

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
});

describe("CurrentlyReading", () => {
  it("shows each book with its cover, title and authors, linking to its page", async () => {
    vi.mocked(listCurrentlyReading).mockResolvedValue({
      books: [
        book("ub-1", {
          title: "The Hobbit",
          authors: ["J.R.R. Tolkien"],
        }),
        book("ub-2"),
      ],
      total: 2,
    });
    await show();
    expect(listCurrentlyReading).toHaveBeenCalledWith("user-1");
    const section = screen.getByRole("region", { name: "Currently reading" });
    const link = within(section).getByRole("link", { name: /The Hobbit/ });
    expect(link.getAttribute("href")).toBe("/books/ub-1");
    expect(link.textContent).toContain("J.R.R. Tolkien");
    expect(within(section).getByRole("link", { name: "Title ub-2" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "See all" }).getAttribute("href")).toBe("/books/shelves?shelf=reading");
    await expectAccessible();
  });

  it("says how many there are when not all fit", async () => {
    vi.mocked(listCurrentlyReading).mockResolvedValue({ books: [book("a")], total: 9 });
    await show();
    expect(screen.getByRole("link", { name: "See all 9" })).toBeTruthy();
  });

  it("points a reader with nothing on the go to their TBR", async () => {
    vi.mocked(listCurrentlyReading).mockResolvedValue({ books: [], total: 0 });
    await show();
    expect(screen.queryByRole("link", { name: /See all/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Pick your next book from your TBR" }).getAttribute("href")).toBe(
      "/books/shelves?shelf=tbr",
    );
    await expectAccessible();
  });
});
