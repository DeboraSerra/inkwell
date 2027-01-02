import type { GoalsReached } from "@/types/goals.type";
import type { Challenge, TropeGenre } from "@/types/challenges.type";
import type { MonthFavorite } from "@/types/favorites.type";
import type { Grave } from "@/types/graveyard.type";
import type { DrawerRow } from "@/types/drawers.type";
import type { ListedRead } from "@/types/reading-list.type";
import type { Review, ReviewPage } from "@/types/reviews.type";
import type { Matrix, YearFavorite } from "@/types/matrix.type";
import type { TrackedSeries } from "@/types/series.type";
import type { AddedYear, FinishedMonth, FinishedYear, Mosaic, ThenVsNow, YearNumbers, YearRecords } from "@/types/stats.type";
import type { TbrYears } from "@/types/tbr.type";
import type { useSquarePopup } from "@/hooks/use-square-popup";
import type { BookFormat, DatePrecision, ReadingStatus, ReadOutcome } from "@/generated/prisma/enums";
import type { PROGRESS_MEASURES } from "@/server/journal/progress.rules";
import type { ReactNode, RefObject } from "react";

// How the reader says where they are in a book. The position is stored as a
// percentage; only which way they used last is kept with the book.
export type ProgressMeasure = (typeof PROGRESS_MEASURES)[number];

// What the "Track progress" form needs to know about a book. `progress` is
// how far into it they are (0 to 100), null until the current read has some.
export type TrackedBook = {
  id: string;
  title: string;
  formats: BookFormat[];
  pageCount: number | null;
  audioMinutes: number | null;
  // How it was tracked last, or null.
  trackBy: ProgressMeasure | null;
  progress: number | null;
  // The last day it was read ("2026-12-26"), in the current read.
  lastReadOn: string | null;
};

// An update as typed. `total` is the book's length as the form shows it, which
// the reader can correct. A finished book needs no `value`: it's all read.
export type ProgressEntry = { measure: ProgressMeasure; value?: number; total?: number; date: Date; finished?: boolean };

// What the way of tracking depends on.
export type TrackingDetails = Pick<TrackedBook, "formats" | "pageCount" | "audioMinutes" | "trackBy">;

export type SessionPosition = { readThroughId: string | null; date: Date; percent: number; createdAt: Date };

// A day something was read, and how much of it was read that day, in whole
// percentages. 0 is less than 1%, and null is no progress at all.
export type ReadingDay = { date: Date; percent: number | null };

// A day of the reading tracker (11e): how much was read on it, of every book added
// up and of each one, in whole percentages. 0 is less than 1%, and null is a day
// logged as read with no progress on it.
export type TrackerDay = { day: string; percent: number | null; books: { id: string; title: string; percent: number | null }[] };

// A book with its updates, to work those out.
export type TrackerBook = { id: string; title: string; sessions: SessionPosition[] };

// `readId` is the read it was for.
export type TrackProgressResult = { error?: string; percent?: number; readId?: string };

// A book in a day of the streak log. `logged` is whether it was read that day.
export type LogBook = {
  id: string;
  title: string;
  authors: string[];
  coverUrl: string | null;
  status: ReadingStatus;
  logged: boolean;
};

export type LoadLogBooksResult = { books?: LogBook[]; error?: string };

// The books to add to a day and to take off it, by UserBook id.
export type LogDayChanges = { added: string[]; removed: string[] };

// `moved` is whether a book moved from the TBR to Reading.
export type LogDayResult = { error?: string; moved?: boolean };

// When a finished read ended, as far as it's known.
export type FinishedRead = { endedAt: Date | null; endedAtPrecision: DatePrecision };

// A read as the streak log orders its books by. No outcome means it's still open.
export type LogRead = FinishedRead & {
  startedAt: Date | null;
  startedAtPrecision: DatePrecision;
  outcome: ReadOutcome | null;
};

// A section of the notebook. `isBuilt` once its page exists (11a2).
// `more` names the pages after its first, when they're always there, and `moreNumbers`
// numbers those of them that go together, such as the trope challenges.
// `moreTitles` says what those are together.
// `isHighlighted` draws a highlighter under its title.
// `reviews` are its pages when it has one for each read, with the read in the address, and
// `pageHeading` is then what each has for a title (11.2a).
export type JournalSection = { slug: string; title: string; isBuilt: boolean; more?: readonly string[]; moreNumbers?: readonly (number | undefined)[]; moreTitles?: readonly (string | undefined)[]; isHighlighted?: boolean; reviews?: readonly ReviewPage[]; pageHeading?: string };

// A page of a year's notebook, in order. The cover and the contents have no
// section, and a long section goes on to pages 2, 3 and so on.
export type JournalPage = {
  section: JournalSection | null;
  isCover: boolean;
  number: number;
  title: string;
  path: string;
};

// Two pages side by side (11a3). The cover and the contents have no left one, and
// the last has no right one when they're odd.
type JournalSpread = { left?: JournalPage; right?: JournalPage };

// Where the links beside a page go.
type PagesBeside = { previous?: JournalPage; next?: JournalPage };

// The page an address opens, with those beside it, and the spread it's in, with
// the left page of those beside that.
export type OpenedPage = PagesBeside & { page: JournalPage; spread: JournalSpread; besideSpread: PagesBeside };

// What's written on a year's pages. Each is only there when a page that needs it is.
export type JournalData = {
  // The year it is for the reader.
  current: number;
  coverMessage?: string | null;
  tbr?: TbrYears;
  series?: TrackedSeries[];
  // The year before's, which an empty tracker offers to take.
  unfinishedSeries?: number;
  readingDays?: TrackerDay[];
  // A percentage, when the year has one.
  dailyGoal?: number | null;
  // In books, when the year has one.
  yearGoal?: number | null;
  mosaic?: Mosaic;
  challenges?: Challenge[];
  // Those a tropes card can be of.
  tropeGenres?: TropeGenre[];
  favorites?: MonthFavorite[];
  matrix?: Matrix;
  goals?: GoalsReached;
  finishedYears?: FinishedYear[];
  finishedMonths?: FinishedMonth[];
  yearNumbers?: YearNumbers;
  addedYears?: AddedYear[];
  yearRecords?: YearRecords;
  thenVsNow?: ThenVsNow;
  yearFavorites?: YearFavorite[];
  graves?: Grave[];
  readingList?: ListedRead[];
  reviews?: Review[];
  authors?: DrawerRow[];
  publishers?: DrawerRow[];
};

// What an address brings: the page to open, and what's written on it and on
// those nearby, by path. `coverMessage` is undefined when the cover isn't nearby.
// `isWide` is whether the pages were counted for two side by side.
export type OpenNotebook = {
  year: number;
  pages: JournalPage[];
  path: string;
  contents: Record<string, ReactNode>;
  isWide: boolean;
  coverMessage?: string | null;
  // The public home page's (F32e), with every page loaded and no address of its own.
  isExample?: boolean;
};

// The notebook the year's layout keeps open, and how a page hands it a new one.
export type NotebookState = { notebook: OpenNotebook | null; open: (notebook: OpenNotebook) => void };

// `place` tells which of two views comes first.
export type NotebookView = { place: number; isCover: boolean; left?: JournalPage; right?: JournalPage };

// A page being turned, between two views. `isHeld` while it's in the reader's
// hand, and `to` is the address it leads to.
export type PageTurn = {
  id: number;
  isForward: boolean;
  isWide: boolean;
  isHeld: boolean;
  lower: NotebookView;
  upper: NotebookView;
  to: string;
};

// A place for a page in the notebook. `role` is what it's for: to be read, only
// on a notebook wide enough for two pages, out of sight as a side of the turning
// page, or out of sight to keep the closed notebook as tall as an open one.
export type NotebookSheet = { page?: JournalPage; isLeft: boolean; role: "shown" | "beside" | "front" | "back" | "sizer" };

// What a page of the notebook knows of its own place: its sheet's role, or that a
// page is turning, or that it's being drawn as an image, with nothing moving.
export type NotebookPageState = NotebookSheet["role"] | "turning" | "image";

// A daily goal reached for half a year, a whole month or the whole year.
export type GoalMilestone = "half" | "month" | "year";

// What a celebration ends in, over the whole page.
export type FinaleKind = "confetti" | "fireworks";

// Its animation: not yet, while the page isn't in view; playing; or over.
export type CelebrationPhase = "waiting" | "playing" | "done";

// A burst of fireworks, in parts of the page's width and height, and when it goes
// off. Each spark flies off at an angle (radians) and a speed.
export type FireworkBurst = { x: number; y: number; at: number; color: number; sparks: { angle: number; speed: number }[] };

// A piece of confetti, shot up from the foot of the page: where from, in parts of its
// width, when, and how fast, in parts of the page a second.
export type ConfettiPiece = { x: number; at: number; across: number; up: number; spin: number; size: number; color: number };

export type LeafHandle = {
  // Puts the outer edge somewhere: 1 is flat on the right, -1 on the left.
  follow: (edge: number) => void;
  // Lets the page fall to one side. `speed` is in whole turns a second.
  settle: (isTurned: boolean, speed: number, done: () => void) => void;
};

// A page in the reader's hand. `furthest` is the most it was pulled, and `shift`
// is from the finger to the page's edge, for one not taken by its corner.
export type HeldCorner = {
  turn: PageTurn;
  startX: number;
  x: number;
  furthest: number;
  time: number;
  speed: number;
  isMoved: boolean;
  shift: number;
  listeners: AbortController;
};

// What turns a page without a link or a corner (use-page-gestures.ts). `lift`
// says whether there was a page to put in the reader's hand.
export type PageGestures = {
  stage: RefObject<HTMLDivElement | null>;
  step: (side: "previous" | "next") => void;
  lift: (event: PointerEvent, side: "previous" | "next") => boolean;
  // Whether the notebook is in a dialog, which keeps the arrows it gets to itself.
  isInDialog?: boolean;
};

// The shapes a page can be saved in, to share (F10).
export type ImageShape = "post" | "story";

// A page of the notebook to save as an image. Neither until it's drawn.
export type PageImage = { path: string; title: string; blob?: Blob; url?: string; isFailed?: boolean };

// What the hidden copy of the notebook (app/journal-images) says as it draws its pages.
export type DrawingMessage =
  | { kind: "pages"; pages: { path: string; title: string }[] }
  | { kind: "page"; path: string; blob: Blob }
  | { kind: "failed"; path: string };

// /journal/<year>, then a section, then its page's number.
export type JournalImagesRouteProps = Readonly<{ params: Promise<{ year: string }> }>;
export type JournalRouteProps = Readonly<{ params: Promise<{ year: string; page?: string[] }> }>;

// A year's cover. Null is the ready-made message.
export type NotebookCover = { year: number; message: string | null };

export type SaveCoverResult = { error?: string };

export type SquarePopupState = ReturnType<typeof useSquarePopup>;

// A year's notebook in the sidebar, and the sections it doesn't have.
export type JournalInfo = { year: number; hidden: readonly string[] };

// A section with a switch in the settings (F39).
export type JournalChoice = Pick<JournalSection, "slug" | "title"> & { isShown: boolean };

export type SaveJournalSectionResult = { error?: string };

// Whether a year used each section that can go unused, by its slug. The mosaic and the
// statistics can't: a past year only has a notebook if a book was finished in it. The books of the month always stay,
// since they can be picked at any time (asked by the user).
export type YearUse = Record<"goals" | "tbr" | "series" | "reading-tracker" | "challenges" | "matrix" | "graveyard", boolean>;
