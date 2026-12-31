// Validates what the shelf page sends. Kept out of the controller because
// everything exported from a "use server" file becomes a public endpoint.
import { z } from "zod";
import { normalizeTagText } from "@/server/books/dedupe";
import { BookFormat, ReadingStatus } from "@/generated/prisma/enums";
import { parsePartialDate } from "./partial-date.rules";
import {
  acquiredFields,
  audioLengthFields,
  audioLengthFor,
  coverUrlField,
  optional,
  parseAcquired,
  parsePastReads,
  pastReadsField,
  pastReadValues,
  pageCountField,
  publisherField,
  parseReadDates,
  readDateFields,
  readStatusField,
  typedAuthorsField,
} from "./manual-book.schema";

const id = z.string().min(1).max(64);

const MAX_READER_TAGS = 10;
const MAX_READER_TAG_LENGTH = 30;
const topicName = z.string().trim().max(60, "Choose a genre or trope from the list.");

// Tags typed as "cozy, small town", or one per line: lower case,
// single-spaced, no repeats.
export function parseTags(text: string): { tags?: string[]; error?: string } {
  const tags = [...new Set(text.split(/[,\n]/).map(normalizeTagText).filter(Boolean))];
  if (tags.length > MAX_READER_TAGS) return { error: `Use at most ${MAX_READER_TAGS} tags.` };
  if (tags.some((tag) => tag.length > MAX_READER_TAG_LENGTH)) {
    return { error: `Keep each tag under ${MAX_READER_TAG_LENGTH + 1} characters.` };
  }
  return { tags };
}
const status = z.enum(ReadingStatus);

// The reader's calendar day ("2026-11-28"), which a move to DNF records.
// Anything else (or a day in the future) is dropped, leaving no date.
const today = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined)
  .transform((value) => {
    if (!value) return undefined;
    const [year, month, day] = value.split("-");
    return parsePartialDate("Today", { year, month, day }).value?.date;
  });

export const changeStatusSchema = z.object({ userBookId: id, status, today });
// The service enforces the real limit; this only stops an oversized request.
export const moveBooksSchema = z.object({ userBookIds: z.array(id).min(1).max(200), status });
export const changeFormatsSchema = z.object({ userBookId: id, formats: z.array(z.enum(BookFormat)).max(3) });
export const heartBookSchema = z.object({ userBookId: id, hearted: z.boolean() });
export const removeBookSchema = z.object({ userBookId: id });
// The shelf's query string, as the client read it. parseShelfFilters then
// keeps only known values; this only stops an oversized request.
export const shelfParamsSchema = z.record(
  z.string().max(20),
  z.union([z.string().max(500), z.array(z.string().max(500)).max(10)]),
);
// The service enforces the real limit; this only stops an oversized request.
export const removeBooksSchema = z.object({ userBookIds: z.array(id).min(1).max(200) });

// A status left out means not started: formats decide between Wishlist and TBR.
const editBookSchema = z
  .object({
    userBookId: id,
    formats: z.array(z.enum(BookFormat, "Choose a valid format.")).max(3),
    status: readStatusField,
    pageCount: pageCountField,
    publisher: publisherField,
    authors: optional(typedAuthorsField),
    coverUrl: coverUrlField,
    ...readDateFields,
    ...audioLengthFields,
    ...acquiredFields,
    pastReads: pastReadsField,
    // Sent only by the edit dialog; left out, the book's topics don't change.
    genre: topicName.optional(),
    trope: topicName.optional(),
    tags: z.string().max(1000).optional(),
  })
  .transform((data, ctx) => {
    const { dates, error } = parseReadDates(data.status, data);
    if (!dates) {
      ctx.addIssue({ code: "custom", message: error ?? "Those dates aren't valid." });
      return z.NEVER;
    }
    // Left empty, or no longer an audiobook, the stored length is removed.
    const length = audioLengthFor(data.formats, data);
    if (length.error) {
      ctx.addIssue({ code: "custom", message: length.error });
      return z.NEVER;
    }
    const past = parsePastReads(data.status, data.pastReads);
    if (!past.pastReads) {
      ctx.addIssue({ code: "custom", message: past.error ?? "Those dates aren't valid." });
      return z.NEVER;
    }
    // Left empty, a stored acquired date is cleared.
    const { acquired, error: acquiredError } = parseAcquired(data.formats, data);
    if (acquiredError) {
      ctx.addIssue({ code: "custom", message: acquiredError });
      return z.NEVER;
    }
    const sentTopics = data.genre !== undefined || data.trope !== undefined || data.tags !== undefined;
    const parsedTags = parseTags(data.tags ?? "");
    if (parsedTags.error) {
      ctx.addIssue({ code: "custom", message: parsedTags.error });
      return z.NEVER;
    }
    const { userBookId, formats, status, pageCount, authors, coverUrl, publisher } = data;
    return {
      topics: sentTopics
        ? { genre: data.genre || null, trope: data.trope || null, tags: parsedTags.tags ?? [] }
        : undefined,
      acquired,
      userBookId,
      formats,
      status,
      pageCount,
      authors,
      coverUrl,
      publisher,
      dates,
      audioMinutes: length.minutes,
      pastReads: past.pastReads,
    };
  });

export function parseEditBook(userBookId: string, formData: FormData) {
  const fields = Object.fromEntries(
    [...formData.entries()].filter(([name]) => name !== "formats" && name !== "userBookId" && !name.startsWith("pastRead")),
  );
  return editBookSchema.safeParse({
    ...fields,
    userBookId,
    formats: formData.getAll("formats"),
    pastReads: pastReadValues(formData),
  });
}

const moveBookSchema = z
  .object({
    userBookId: id,
    status: z.enum([ReadingStatus.READING, ReadingStatus.FINISHED]),
    ...readDateFields,
  })
  .transform((data, ctx) => {
    const { dates, error } = parseReadDates(data.status, data);
    if (!dates) {
      ctx.addIssue({ code: "custom", message: error ?? "Those dates aren't valid." });
      return z.NEVER;
    }
    return { userBookId: data.userBookId, status: data.status, dates };
  });

export function parseMoveBook(userBookId: string, status: ReadingStatus, formData: FormData) {
  return moveBookSchema.safeParse({ ...Object.fromEntries(formData.entries()), userBookId, status });
}
