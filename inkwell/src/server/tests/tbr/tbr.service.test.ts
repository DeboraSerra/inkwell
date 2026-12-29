import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findUserById } from "@/server/auth/user.model";
import { listReadBooks } from "@/server/library/library.model";
import { createTbrEvents, listTbrEvents } from "@/server/tbr/tbr-event.model";
import { getTbrYears, listTbrYears, recordTbrChanges } from "@/server/tbr/tbr.service";
import type { ReadingState } from "@/types/library.type";

vi.mock("@/server/auth/user.model");
vi.mock("@/server/library/library.model");
vi.mock("@/server/tbr/tbr-event.model");

const tbr: ReadingState = { status: "TO_READ", formats: ["EBOOK"] };
const reading: ReadingState = { status: "READING", formats: ["EBOOK"] };
const tx = "tx" as never;

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ now: new Date("2026-12-31T23:30:00Z") });
});
afterEach(() => vi.useRealTimers());

describe("recordTbrChanges", () => {
  it("records together the changes that touch the TBR, on the reader's day", async () => {
    vi.mocked(findUserById).mockResolvedValue({ timeZone: "Europe/Berlin" } as never);
    await recordTbrChanges(
      "user-1",
      [
        { userBookId: "a", before: null, after: tbr },
        { userBookId: "b", before: reading, after: null },
        { userBookId: "c", before: tbr, after: null },
      ],
      tx,
    );
    const date = new Date("2027-01-01");
    expect(findUserById).toHaveBeenCalledExactlyOnceWith("user-1", tx);
    expect(createTbrEvents).toHaveBeenCalledExactlyOnceWith(
      "user-1",
      [
        { userBookId: "a", formatsBefore: [], formatsAfter: ["EBOOK"], reason: "ADDED", date },
        { userBookId: null, formatsBefore: ["EBOOK"], formatsAfter: [], reason: "REMOVED", date },
      ],
      tx,
    );
  });

  it("asks the database nothing when the TBR is untouched", async () => {
    await recordTbrChanges("user-1", [{ userBookId: "a", before: reading, after: reading }], tx);
    expect(findUserById).not.toHaveBeenCalled();
    expect(createTbrEvents).not.toHaveBeenCalled();
  });
});

describe("getTbrYears", () => {
  it("stops at the reader's month, and uses the date they got each book", async () => {
    // Already January in Berlin.
    vi.mocked(findUserById).mockResolvedValue({ timeZone: "Europe/Berlin" } as never);
    const event = { formatsBefore: [], formatsAfter: ["EBOOK"], reason: "ADDED" };
    vi.mocked(listTbrEvents).mockResolvedValue([
      { ...event, userBookId: "a", date: new Date("2026-11-05"), userBook: null },
      { ...event, userBookId: "b", date: new Date("2026-12-05"), userBook: { acquiredAt: new Date("2026-11-20"), acquiredAtPrecision: "DAY", addedAt: new Date("2026-12-05") } },
      { ...event, userBookId: "c", date: new Date("2026-12-05"), userBook: { acquiredAt: null, acquiredAtPrecision: "DAY", addedAt: new Date("2026-12-05") } },
    ] as never);
    // Got in October and started in December, before anything was recorded about it.
    vi.mocked(listReadBooks).mockResolvedValue([
      {
        id: "d",
        formats: ["AUDIO"],
        acquiredAt: new Date("2026-10-02"),
        acquiredAtPrecision: "DAY",
        addedAt: new Date("2026-12-06"),
        readThroughs: [{ startedAt: new Date("2026-12-03"), startedAtPrecision: "DAY", endedAt: null, endedAtPrecision: "DAY" }],
      },
    ] as never);
    const years = await getTbrYears("user-1", 2026);
    const month = (initial: number, added: number, removed: number, isEstimate = false) => ({ initial, added, removed, total: initial + added - removed, isEstimate });
    expect(years.ALL).toEqual([...Array(9).fill(null), month(0, 1, 0, true), month(1, 2, 0), month(3, 1, 1)]);
    expect(years.EBOOK.slice(9)).toEqual([month(0, 0, 0, true), month(0, 2, 0), month(2, 1, 0)]);
    expect(years.AUDIO.slice(9)).toEqual([month(0, 1, 0, true), month(1, 0, 0), month(1, 0, 1)]);
    expect(years.PHYSICAL.at(-1)).toEqual(month(0, 0, 0));
    expect((await getTbrYears("user-1", 2027)).ALL[0]).toEqual(month(3, 0, 0));
    expect(listTbrEvents).toHaveBeenCalledWith("user-1");
    expect(listReadBooks).toHaveBeenCalledWith("user-1");
  });
});

it("knows which years had a book on the TBR", async () => {
  vi.mocked(findUserById).mockResolvedValue(null);
  const event = { userBookId: "a", userBook: null };
  vi.mocked(listTbrEvents).mockResolvedValue([
    { ...event, formatsBefore: [], formatsAfter: ["EBOOK"], reason: "ADDED", date: new Date("2023-03-05") },
    { ...event, formatsBefore: ["EBOOK"], formatsAfter: [], reason: "STARTED", date: new Date("2024-02-01") },
  ] as never);
  vi.mocked(listReadBooks).mockResolvedValue([]);
  // None before the first book, and none left in 2025.
  await expect(listTbrYears("user-1", [2022, 2023, 2024, 2025])).resolves.toEqual([2023, 2024]);
  expect(listTbrEvents).toHaveBeenCalledWith("user-1");
});
