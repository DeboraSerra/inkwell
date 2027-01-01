import { ReadingStatus } from "@/generated/prisma/enums";
import type {
  MergedEntry,
  MergedRead,
  MergingEntry,
  OwnDetails,
  ReadingState,
} from "@/types/library.type";
import {
  acquiredFields,
  acquiredOf,
  isEarlierAcquired,
} from "./acquired.rules";
import { changeFormats, notStartedStatusFor } from "./status.rules";

// Making one library entry of two for the same book (F8). Pure functions.

const lastEnd = (reads: readonly MergedRead[]) =>
  Math.max(0, ...reads.map(({ endedAt }) => endedAt?.getTime() ?? 0));
const isDone = (status: ReadingStatus) =>
  status === ReadingStatus.FINISHED || status === ReadingStatus.DNF;

// The list and formats of both together: being read if either is, else where the last read
// that ended left it, else waiting.
export function mergedState(
  keep: ReadingState & { readThroughs: readonly MergedRead[] },
  drop: ReadingState & { readThroughs: readonly MergedRead[] },
): ReadingState {
  const { formats } = changeFormats(keep, [...keep.formats, ...drop.formats]);
  const both = [keep, drop];
  if (both.some(({ status }) => status === ReadingStatus.READING))
    return { status: ReadingStatus.READING, formats };
  const done = both
    .filter(({ status }) => isDone(status))
    .sort((a, b) => lastEnd(b.readThroughs) - lastEnd(a.readThroughs));
  return {
    status: done.at(0)?.status ?? notStartedStatusFor(formats),
    formats,
  };
}

const NO_DETAILS: OwnDetails = {
  authors: [],
  authorSearch: "",
  pageCount: null,
  coverUrl: null,
  publisher: null,
};

// The reader's own cover, authors, publisher and pages after a replacement. `edits` is what they chose
// for those on the book replaced: true keeps them, false takes them off. An edition already
// in the library has its own, which show where nothing else is kept.
export function detailsAfter(
  replaced: OwnDetails,
  edits: boolean,
  existing: OwnDetails = NO_DETAILS,
): OwnDetails {
  if (!edits) return existing;
  const authors = replaced.authors.length ? replaced : existing;
  return {
    authors: authors.authors,
    authorSearch: authors.authorSearch,
    pageCount: replaced.pageCount ?? existing.pageCount,
    coverUrl: replaced.coverUrl ?? existing.coverUrl,
    publisher: replaced.publisher ?? existing.publisher,
  };
}

// Everything the entry that stays holds once the other is merged into it.
export function mergedEntry(
  keep: MergingEntry,
  drop: MergingEntry,
  edits: boolean,
): MergedEntry {
  const genre = keep.genreEdited ? keep : drop;
  const trope = keep.tropeEdited ? keep : drop;
  const tags = keep.tagsEdited ? keep : drop;
  const { authors, authorSearch, pageCount, coverUrl, publisher } = detailsAfter(
    drop,
    edits,
    keep,
  );
  return {
    ...mergedState(keep, drop),
    ...acquiredFields(
      isEarlierAcquired(keep.acquiredAt, acquiredOf(drop))
        ? acquiredOf(drop)
        : acquiredOf(keep),
    ),
    authors,
    authorSearch,
    pageCount,
    coverUrl,
    publisher,
    audioMinutes: keep.audioMinutes ?? drop.audioMinutes,
    trackBy: keep.trackBy ?? drop.trackBy,
    hearted: keep.hearted || drop.hearted,
    genreId: genre.genreId,
    genreEdited: genre.genreEdited,
    tropeId: trope.tropeId,
    tropeEdited: trope.tropeEdited,
    tags: tags.tags,
    tagsEdited: tags.tagsEdited,
    tagSearch: tags.tagSearch,
  };
}

// How many reads of one are likely the other's too: ended the same way on the same day.
export function repeatedReads(
  keep: readonly MergedRead[],
  drop: readonly MergedRead[],
) {
  const keyOf = ({ outcome, endedAt, endedAtPrecision }: MergedRead) =>
    outcome && endedAt
      ? `${outcome}|${endedAtPrecision}|${endedAt.getTime()}`
      : null;
  const known = new Set(keep.map(keyOf));
  return drop.filter((read) => keyOf(read) !== null && known.has(keyOf(read)))
    .length;
}

// The start of a read made of two that were going: the earliest known.
export function earliestStart(
  a: Pick<MergedRead, "startedAt" | "startedAtPrecision">,
  b: Pick<MergedRead, "startedAt" | "startedAtPrecision">,
) {
  const first =
    !a.startedAt || (b.startedAt && b.startedAt < a.startedAt) ? b : a;
  return {
    startedAt: first.startedAt,
    startedAtPrecision: first.startedAtPrecision,
  };
}
