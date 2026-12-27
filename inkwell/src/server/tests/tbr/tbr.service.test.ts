import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { findUserById } from "@/server/auth/user.model";
import { createTbrEvents } from "@/server/tbr/tbr-event.model";
import { recordTbrChanges } from "@/server/tbr/tbr.service";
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
