import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findUserById } from "@/server/auth/user.model";
import { createTbrEvents, listTbrEvents } from "@/server/tbr/tbr-event.model";
import { getTbrYears, recordTbrChanges } from "@/server/tbr/tbr.service";
import type { ReadingState } from "@/types/library.type";

vi.mock("@/server/auth/user.model");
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
      { ...event, userBookId: "b", date: new Date("2026-12-05"), userBook: { acquiredAt: new Date("2026-11-20"), acquiredAtPrecision: "DAY" } },
      { ...event, userBookId: "c", date: new Date("2026-12-05"), userBook: { acquiredAt: null, acquiredAtPrecision: "DAY" } },
    ] as never);
    const years = await getTbrYears("user-1", 2026);
    expect(years.EBOOK).toEqual(years.ALL);
    expect(years.AUDIO.months.at(-1)).toEqual({ initial: 0, added: 0, removed: 0, total: 0 });
    expect(years.ALL).toEqual({
      began: "2026-11",
      isCurrent: false,
      months: [...Array(10).fill(null), { initial: 0, added: 2, removed: 0, total: 2 }, { initial: 2, added: 1, removed: 0, total: 3 }],
    });
    expect((await getTbrYears("user-1", 2027)).ALL.months[0]).toEqual({ initial: 3, added: 0, removed: 0, total: 3 });
    expect(listTbrEvents).toHaveBeenCalledWith("user-1");
  });
});
