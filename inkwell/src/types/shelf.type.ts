import type { BookFormat, LengthCategory, ReadingStatus } from "@/generated/prisma/enums";
import type { PAGE_SIZES, SHELF_SORTS, shelfHref } from "@/server/library/shelf-filters";

export type PageSize = (typeof PAGE_SIZES)[number];

export type ShelfSort = (typeof SHELF_SORTS)[number];

// A year the Finished shelf can be filtered by, or "none" for the books with no
// finish date.
export type FinishedYear = number | "none";

// A length the shelf can be filtered by, or "none" for the books with no page count.
export type BookLength = LengthCategory | "none";

export type ShelfFilters = {
  shelf: string;
  // The list shown, or undefined on Owned, which shows every list.
  status?: ReadingStatus;
  // Only books with at least one format (the Owned shelf).
  owned: boolean;
  formats: BookFormat[];
  // Genre and trope names: a book matches any genre ticked and any trope ticked.
  genres: string[];
  tropes: string[];
  // Only on Finished: the books finished in this year.
  year?: FinishedYear;
  // Any length ticked. The AI's guess counts for a book with no pages, unless `onlyPages`.
  lengths: BookLength[];
  onlyPages?: boolean;
  // Language codes, or "none": a book matches by any of its editions.
  languages: string[];
  search: string;
  page: number;
  // Only when the URL asks for one; otherwise the cookie or device decides.
  perPage?: PageSize;
  sort: ShelfSort;
};

export type ShelfParams = Record<string, string | string[] | undefined>;

// What a component asks the shelf to show: a shelf and its filters.
export type ShelfView = Parameters<typeof shelfHref>[0];

// The search, filters, order and page kept for the shelf they were set on.
export type ShelfViewState = { shelf: string; params: ShelfParams };

// The curated genres and tropes for the shelf's filter, each trope with the
// genres it belongs to.
export type TopicLists = { genres: string[]; tropes: { name: string; genres: string[] }[] };

// The genre and trope names in use in a reader's library.
export type TopicNames = { genres: string[]; tropes: string[] };
