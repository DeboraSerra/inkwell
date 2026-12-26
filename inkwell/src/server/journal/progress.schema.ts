// Validates the "Track progress" form. Kept out of the controller because
// everything exported from a "use server" file becomes a public endpoint.
import { z } from "zod";
import { parseAudioLength } from "@/server/library/audio-length.rules";
import { parsePartialDate } from "@/server/library/partial-date.rules";
import type { ProgressEntry, ProgressMeasure } from "@/types/journal.type";
import { isTime, PROGRESS_MEASURES } from "./progress.rules";

const MAX_PAGES = 50_000;
const WHOLE_NUMBER = /^\d{1,5}$/;
const INVALID = "That request isn't valid.";

const text = z.string().max(20).default("");
const fields = z.object({
  userBookId: z.string().min(1).max(64),
  measure: z.enum(PROGRESS_MEASURES),
  value: text,
  hours: text,
  minutes: text,
  totalPages: text,
  audioHours: text,
  audioMinutes: text,
  today: text,
  finished: text,
});

// The reader's calendar day. Theirs can be a day off the server's, so the
// server's is only used when none was sent or it isn't a real one.
function readingDay(today: string, now: Date) {
  const [year, month, day] = today.split("-");
  const parsed = day ? parsePartialDate("Today", { year, month, day }, now).value : undefined;
  return parsed?.date ?? new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

// A time may be zero, unlike a length: nothing left is the end of the book.
function parseTime(hours: string, minutes: string) {
  if (/^0*$/.test(hours) && /^0*$/.test(minutes)) {
    return hours || minutes ? { value: 0 } : { error: "Enter the hours, the minutes or both." };
  }
  const { minutes: value, error } = parseAudioLength(hours, minutes);
  return { value, error };
}

function parseNumber(typed: string, measure: ProgressMeasure) {
  if (!typed) return { error: measure === "PAGE" ? "Enter the page you're on." : "Enter a percentage." };
  if (!WHOLE_NUMBER.test(typed)) return { error: "Enter a whole number." };
  const value = Number(typed);
  if (measure === "PERCENT" && value > 100) return { error: "Enter a percentage from 0 to 100." };
  return { value };
}

function parseTotal(input: z.infer<typeof fields>): { total?: number; error?: string } {
  if (isTime(input.measure)) {
    const { minutes, error } = parseAudioLength(input.audioHours, input.audioMinutes);
    return { total: minutes, error };
  }
  const pages = input.totalPages.trim();
  if (input.measure === "PERCENT" || !pages) return {};
  const total = WHOLE_NUMBER.test(pages) ? Number(pages) : 0;
  return total >= 1 && total <= MAX_PAGES ? { total } : { error: `Enter the book's pages, from 1 to ${MAX_PAGES}.` };
}

export function parseProgress(
  userBookId: unknown,
  formData: FormData,
  now = new Date(),
): { userBookId?: string; entry?: ProgressEntry; error?: string } {
  const parsed = fields.safeParse({ ...Object.fromEntries(formData), userBookId });
  if (!parsed.success) return { error: INVALID };
  const input = parsed.data;
  // Where they are doesn't matter for a book marked as finished.
  const finished = input.finished === "1";
  const position = isTime(input.measure)
    ? parseTime(input.hours.trim(), input.minutes.trim())
    : parseNumber(input.value.trim(), input.measure);
  if (!finished && position.value === undefined) return { error: position.error ?? INVALID };
  const length = parseTotal(input);
  if (length.error) return { error: length.error };
  return {
    userBookId: input.userBookId,
    entry: {
      measure: input.measure,
      value: finished ? undefined : position.value,
      total: length.total,
      date: readingDay(input.today, now),
      finished,
    },
  };
}

export function parseReadToday(userBookId: unknown, today: unknown, now = new Date()) {
  const parsed = z.object({ userBookId: fields.shape.userBookId, today: text }).safeParse({ userBookId, today });
  if (!parsed.success) return { error: INVALID };
  return { userBookId: parsed.data.userBookId, date: readingDay(parsed.data.today, now) };
}
