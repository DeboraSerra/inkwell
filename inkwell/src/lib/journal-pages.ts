import type {
  JournalPage,
  JournalSection,
  NotebookView,
  OpenedPage,
} from "@/types/journal.type";

// The notebook's sections, in the order of a reading year: its goals, what's waiting to be
// read, the reading, the challenges, the favorites, then looking back. Reviews
// are last since they take the most pages. One is only in the notebook once
// it's built, so no link leads to an empty page.
export const JOURNAL_SECTIONS: readonly JournalSection[] = [
  // First, right after the contents (F40, asked by the user).
  { slug: "goals", title: "Reading goals", isBuilt: true, isHighlighted: true },
  {
    slug: "tbr",
    title: "TBR tracker",
    // In the order of TBR_VIEWS (tbr-views.ts).
    more: ["Ebook TBR", "Physical TBR", "Audiobook TBR"],
    isBuilt: true,
    isHighlighted: true,
  },
  { slug: "series", title: "Series tracker", isBuilt: true, isHighlighted: true },
  { slug: "reading-tracker", title: "Reading tracker", isBuilt: true, isHighlighted: true },
  { slug: "authors", title: "Author tracker", isBuilt: true, isHighlighted: true },
  { slug: "publishers", title: "Publisher tracker", isBuilt: true, isHighlighted: true },
  // The key, then the books.
  { slug: "mosaic", title: "Reading mosaic", isBuilt: true, isHighlighted: true },
  { slug: "booktris", title: "Booktris", isBuilt: true, isHighlighted: true },
  // Picking one, then a page for each started (challenge-kinds.ts).
  { slug: "challenges", title: "Reading challenges", isBuilt: true, isHighlighted: true },
  { slug: "favorites", title: "Book of the month", isBuilt: true, isHighlighted: true },
  { slug: "matrix", title: "Book matrix", isBuilt: true, isHighlighted: true },
  // A list of its pages, then each of them.
  {
    slug: "statistics",
    title: "Reading statistics",
    more: ["Books by month", "Covers by month", "The year in numbers", "Books added", "The year's records", "Then vs now"],
    isBuilt: true,
    isHighlighted: true,
  },
  { slug: "graveyard", title: "DNF graveyard", isBuilt: true, isHighlighted: true },
  { slug: "reading-list", title: "Reading list", isBuilt: true, isHighlighted: true },
  { slug: "reviews", title: "Book reviews", pageHeading: "Book review", isBuilt: true, isHighlighted: true },
];

// The cover and the contents.
const FRONT_PAGES = 2;

// While developing, those still to be built are there too, as blank pages, so
// there is something to turn.
export const shownSections = (
  isDevelopment = process.env.NODE_ENV === "development",
) => JOURNAL_SECTIONS.filter(({ isBuilt }) => isBuilt || isDevelopment);

// A section's first page has no number, so each page has one address.
export function journalPath(year: number, slug?: string, number = 1) {
  const parts = ["/journal", year, slug, number > 1 ? number : undefined];
  return parts.filter((part) => part !== undefined).join("/");
}

// A read's review, which keeps its address when others are finished before it.
export const reviewPath = (year: number, readId: string) => `${journalPath(year, "reviews")}/${readId}`;

// A year's pages: the cover, the contents, then each section's. `counts` has how many a
// section takes when that depends on the reader.
export function journalPages(
  year: number,
  sections: readonly JournalSection[],
  counts: Readonly<Record<string, number>> = {},
): JournalPage[] {
  const front = { section: null, number: 1 };
  const cover = { ...front, isCover: true, title: "Cover", path: journalPath(year) };
  const contents = { ...front, isCover: false, title: "Contents", path: journalPath(year, "contents") };
  const rest = sections.flatMap((section) => {
    if (section.reviews?.length) {
      return section.reviews.map(({ id, title }, index) => ({ section, isCover: false, number: index + 1, title, path: reviewPath(year, id) }));
    }
    return Array.from({ length: counts[section.slug] ?? 1 + (section.more?.length ?? 0) }, (_, index) => ({
      section,
      isCover: false,
      number: index + 1,
      title: index > 0 ? (section.more?.[index - 1] ?? `${section.title}, page ${index + 1}`) : section.title,
      path: journalPath(year, section.slug, index + 1),
    }));
  });
  return [cover, contents, ...rest];
}

// The number of a page that goes on with its section, or undefined for a first
// page and for one with a name of its own.
export const continuedNumber = ({ section, number }: JournalPage) =>
  section && number > 1 && !section.reviews?.length && !section.more?.[number - 2] ? number : undefined;

// The review on a page, or undefined.
export const reviewOn = ({ section, number }: JournalPage) => section?.reviews?.at(number - 1);

// The number a page shows beside the year: where it is in its section, or for one with
// a name of its own, among those it goes with. The reviews are all numbered, unless there's
// only one.
export const shownNumber = (page: JournalPage) => {
  if (reviewOn(page)) return page.section?.reviews?.at(1) && page.number;
  return continuedNumber(page) ?? page.section?.moreNumbers?.[page.number - 2];
};

// What those it's numbered with are together, such as "Trope challenges".
export const groupTitle = ({ section, number }: JournalPage) => section?.moreTitles?.[number - 2];

// Those that can be saved as images (F10): all but a list to pick a challenge from and
// the statistics' own contents.
const NOT_IMAGES = new Set(["challenges", "statistics"]);
export const imagePages = (pages: readonly JournalPage[]) =>
  pages.filter(({ section, number }) => !section || number > 1 || !NOT_IMAGES.has(section.slug));

// Whether an address is in a year's notebook.
export const isInYear = (year: number, pathname: string) => `${pathname}/`.startsWith(`${journalPath(year)}/`);

// Whether an address is a page's section, on any of its pages.
export const isPageOpen = ({ section, path }: JournalPage, pathname: string) =>
  pathname === path || (section !== null && pathname.startsWith(`${path}/`));

// The page an address opens, alone and in its spread, or undefined. The cover and
// the contents each stand alone, the contents beside the inside of the cover, and
// spreads are the pages after them, two by two.
export function openPage(
  pages: readonly JournalPage[],
  path: string,
): OpenedPage | undefined {
  const index = pages.findIndex((page) => page.path === path);
  if (index < 0) return undefined;
  const isAlone = index < FRONT_PAGES;
  const first = isAlone ? index : index - (index % 2);
  return {
    page: pages[index],
    previous: index > 0 ? pages[index - 1] : undefined,
    next: pages.at(index + 1),
    spread: isAlone ? { right: pages[index] } : { left: pages[first], right: pages.at(first + 1) },
    besideSpread: {
      previous: first > 0 ? pages[first - (first > FRONT_PAGES ? 2 : 1)] : undefined,
      next: pages.at(first + (isAlone ? 1 : 2)),
    },
  };
}

// The pages in the spreads before, at and after an address, which are loaded
// with it so that a turn has nothing to wait for.
export function nearbyPages(pages: readonly JournalPage[], path: string) {
  const opened = openPage(pages, path);
  if (!opened) return [];
  const { spread, besideSpread } = opened;
  const placeOf = (page?: JournalPage) => (page ? pages.indexOf(page) : -1);
  const from = Math.max(0, placeOf(besideSpread.previous));
  const last = besideSpread.next ? openPage(pages, besideSpread.next.path)?.spread.right ?? besideSpread.next : (spread.right ?? spread.left);
  return pages.slice(from, placeOf(last) + 1);
}

// What is seen of an open notebook: a spread, or one page, which is always on
// the right of the spine. So are the cover and the contents, with no page on
// their left.
export function viewOf(
  pages: readonly JournalPage[],
  path: string,
  isWide: boolean,
): NotebookView | undefined {
  const opened = openPage(pages, path);
  if (!opened) return undefined;
  const { page, spread } = opened;
  if (page.isCover || !isWide) return { place: pages.indexOf(page), isCover: page.isCover, right: page };
  return { place: pages.indexOf(spread.left ?? page), isCover: false, left: spread.left, right: spread.right };
}

// A long list cut into the lines of each page. One with nothing still has a
// page, to say so.
export function linesByPage<T>(lines: readonly T[], perPage: number): T[][] {
  const count = Math.max(1, Math.ceil(lines.length / perPage));
  return Array.from({ length: count }, (_, index) =>
    lines.slice(index * perPage, (index + 1) * perPage),
  );
}
