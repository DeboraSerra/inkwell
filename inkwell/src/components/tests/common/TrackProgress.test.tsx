import { TrackProgress } from "@/components/common/FormFields/TrackProgress";
import { toast } from "@/components/ui/toast";
import { localToday } from "@/lib/date-input";
import {
  markReadToday,
  trackProgress,
} from "@/server/journal/journal.controller";
import type { TrackedBook } from "@/types/journal.type";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectAccessible } from "../a11y";

const context = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("@/hooks/use-books-context", () => ({
  useBooksContext: () => context,
}));
const offerRating = vi.hoisted(() => vi.fn());
vi.mock("@/hooks/use-offer-rating", () => ({ useOfferRating: () => offerRating }));
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("@/server/journal/journal.controller", () => ({
  markReadToday: vi.fn(),
  trackProgress: vi.fn(),
}));

const book: TrackedBook = {
  id: "ub-1",
  title: "Dune",
  formats: ["EBOOK", "AUDIO"],
  pageCount: 320,
  audioMinutes: 600,
  trackBy: null,
  progress: 25,
  lastReadOn: localToday(),
};
const open = async (changes: Partial<TrackedBook> = {}) => {
  render(
    <TrackProgress book={{ ...book, ...changes }}>
      {({ button, form }) => (
        <main>
          {button}
          {form}
        </main>
      )}
    </TrackProgress>,
  );
  await userEvent.click(toggle());
};
const toggle = () => screen.getByRole("button", { name: "Track progress" });
const trackBy = async (name: string) => {
  await userEvent.click(screen.getByRole("combobox", { name: "Track by" }));
  await userEvent.click(await screen.findByRole("option", { name }));
};
const value = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label).value;
const sent = () =>
  Object.fromEntries(vi.mocked(trackProgress).mock.calls[0][1]);
const retype = async (label: string, text: string) => {
  await userEvent.clear(screen.getByLabelText(label));
  await userEvent.type(screen.getByLabelText(label), text);
};
const update = () =>
  userEvent.click(screen.getByRole("button", { name: "Update" }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(trackProgress).mockResolvedValue({ percent: 50 });
});

describe("TrackProgress", () => {
  it("opens in place on where the reader was, and saves the new page with their day", async () => {
    await open();
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    expect([value("Page you're on"), value("Pages in the book")]).toEqual([
      "80",
      "320",
    ]);
    await expectAccessible();
    await retype("Page you're on", "160");
    await update();
    expect(trackProgress).toHaveBeenCalledWith("ub-1", expect.any(FormData));
    expect(sent()).toMatchObject({
      measure: "PAGE",
      value: "160",
      totalPages: "320",
      today: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    });
    expect(sent()).not.toHaveProperty("finished");
    expect(screen.queryByRole("form")).toBeNull();
    expect(document.activeElement).toBe(toggle());
    expect(router.refresh).toHaveBeenCalledTimes(1);
    expect(toast.add).toHaveBeenCalledWith({
      description: "Progress saved: 50%.",
    });
    expect(offerRating).not.toHaveBeenCalled();
  });

  it("scrolls to the form when it opens, which can be below a phone's screen", async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    await open();
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(screen.getByRole("form"));
  });

  it("converts the number between the four ways", async () => {
    await open();
    await trackBy("Percentage");
    expect(value("Percentage read")).toBe("25");
    await trackBy("Time listened");
    expect([value("Hours listened"), value("Minutes listened")]).toEqual([
      "2",
      "30",
    ]);
    expect([
      value("Audiobook's length, hours"),
      value("Audiobook's length, minutes"),
    ]).toEqual(["10", "00"]);
    await trackBy("Time remaining");
    expect([value("Hours remaining"), value("Minutes remaining")]).toEqual([
      "7",
      "30",
    ]);
    await expectAccessible();
    await update();
    expect(sent()).toMatchObject({
      measure: "TIME_LEFT",
      hours: "7",
      minutes: "30",
      audioHours: "10",
    });
  });

  it("shows times as 0:00, with two digits for the minutes", async () => {
    await open({ trackBy: "TIME_LISTENED", audioMinutes: 605, progress: 20 });
    expect(screen.getByRole("group", { name: "Progress" }).textContent).toBe(
      ":/:",
    );
    expect([value("Hours listened"), value("Minutes listened")]).toEqual([
      "2",
      "01",
    ]);
    expect([
      value("Audiobook's length, hours"),
      value("Audiobook's length, minutes"),
    ]).toEqual(["10", "05"]);
    await retype("Minutes listened", "5");
    // Not while it's being typed, which could be the start of 50.
    expect(value("Minutes listened")).toBe("5");
    await userEvent.tab();
    expect(value("Minutes listened")).toBe("05");
    await expectAccessible();
    await update();
    expect(sent()).toMatchObject({
      hours: "2",
      minutes: "05",
      audioHours: "10",
      audioMinutes: "05",
    });
  });

  it("moves between hours and minutes as they're typed and deleted", async () => {
    await open({ trackBy: "TIME_LISTENED", progress: null });
    await userEvent.click(screen.getByLabelText("Hours listened"));
    await userEvent.keyboard("10:05");
    expect([value("Hours listened"), value("Minutes listened")]).toEqual(["10", "05"]);
    await userEvent.keyboard("{Backspace}{Backspace}");
    expect(document.activeElement).toBe(screen.getByLabelText("Minutes listened"));
    // Only moves, then deletes from the end.
    await userEvent.keyboard("{Backspace}");
    expect(document.activeElement).toBe(screen.getByLabelText("Hours listened"));
    expect(value("Hours listened")).toBe("10");
    await userEvent.keyboard("{Backspace}");
    expect(value("Hours listened")).toBe("1");
    expect(value("Minutes listened")).toBe("");
  });

  it("keeps the length apart from the position", async () => {
    await open({ trackBy: "TIME_LISTENED" });
    const hours = screen.getByLabelText("Audiobook's length, hours");
    await userEvent.clear(hours);
    await userEvent.keyboard("{Backspace}");
    expect(document.activeElement).toBe(hours);
    await userEvent.keyboard("12:3");
    expect([value("Audiobook's length, hours"), value("Audiobook's length, minutes")]).toEqual(["12", "3"]);
  });

  it("opens on the way the book was tracked last", async () => {
    await open({ trackBy: "TIME_LISTENED" });
    expect(
      screen.getByRole("combobox", { name: "Track by" }).textContent,
    ).toContain("Time listened");
    expect([value("Hours listened"), value("Minutes listened")]).toEqual([
      "2",
      "30",
    ]);
  });

  it("converts what's typed, and back without losing the page", async () => {
    await open();
    await retype("Page you're on", "119");
    await trackBy("Percentage");
    expect(value("Percentage read")).toBe("37");
    await trackBy("Pages");
    expect(value("Page you're on")).toBe("119");
  });

  it("sends an edited page count", async () => {
    await open();
    await retype("Pages in the book", "400");
    await update();
    expect(sent()).toMatchObject({ value: "80", totalPages: "400" });
  });

  it("offers no time for a book without an audiobook", async () => {
    await open({ formats: ["PHYSICAL"] });
    await userEvent.click(screen.getByRole("combobox", { name: "Track by" }));
    expect(
      (await screen.findAllByRole("option")).map(
        (option) => option.textContent,
      ),
    ).toEqual(["Pages", "Percentage"]);
  });

  it("leaves pages and times blank at 0%, with the total filled in", async () => {
    vi.mocked(trackProgress).mockResolvedValue({
      error: "Enter the hours, the minutes or both.",
    });
    await open({ trackBy: "TIME_LEFT", progress: 0 });
    expect([value("Hours remaining"), value("Minutes remaining")]).toEqual([
      "",
      "",
    ]);
    expect([
      value("Audiobook's length, hours"),
      value("Audiobook's length, minutes"),
    ]).toEqual(["10", "00"]);
    // Sent blank, which is refused, rather than as nothing remaining.
    await update();
    expect(sent()).toMatchObject({
      measure: "TIME_LEFT",
      hours: "",
      minutes: "",
    });
    await trackBy("Time listened");
    expect([value("Hours listened"), value("Minutes listened")]).toEqual([
      "",
      "",
    ]);
    await trackBy("Pages");
    expect([value("Page you're on"), value("Pages in the book")]).toEqual([
      "",
      "320",
    ]);
    await trackBy("Percentage");
    expect(value("Percentage read")).toBe("0");
  });

  it("starts empty for a book with no progress or length", async () => {
    await open({ pageCount: null, audioMinutes: null, progress: null });
    expect(value("Percentage read")).toBe("");
    await trackBy("Pages");
    expect([value("Page you're on"), value("Pages in the book")]).toEqual([
      "",
      "",
    ]);
  });

  it("marks the book as finished, and shows the shelves again", async () => {
    vi.mocked(trackProgress).mockResolvedValue({ percent: 100, readId: "r1" });
    await open();
    await userEvent.click(
      screen.getByRole("checkbox", { name: "Mark as finished" }),
    );
    expect(
      screen.getByLabelText<HTMLInputElement>("Page you're on").disabled,
    ).toBe(true);
    await update();
    expect(sent()).toMatchObject({ finished: "1" });
    expect(context.refresh).toHaveBeenCalledTimes(1);
    expect(toast.add).toHaveBeenCalledWith({
      description: "Moved to Finished.",
    });
    expect(offerRating).toHaveBeenCalledWith({ id: "r1", title: "Dune", owned: expect.any(Array) });
  });

  it("stays open with what was typed when it's refused", async () => {
    vi.mocked(trackProgress).mockResolvedValue({
      error: "This book has 320 pages.",
    });
    await open();
    await retype("Page you're on", "400");
    await update();
    expect(screen.getByRole("alert").textContent).toBe(
      "This book has 320 pages.",
    );
    expect(value("Page you're on")).toBe("400");
    expect(router.refresh).not.toHaveBeenCalled();
  });
});

describe("“I read today”", () => {
  const show = (lastReadOn: string | null, changes: Partial<TrackedBook> = {}) => (
    <TrackProgress book={{ ...book, progress: null, lastReadOn, ...changes }}>
      {({ button, form }) => (
        <main>
          {button}
          {form}
        </main>
      )}
    </TrackProgress>
  );
  const readToday = () => screen.getByRole("button", { name: "I read today" });

  it("comes first for a book not read today, then the same button tracks it", async () => {
    vi.mocked(markReadToday).mockResolvedValue({});
    const { rerender } = render(show("2026-01-01"));
    await expectAccessible();
    await userEvent.click(readToday());
    expect(markReadToday).toHaveBeenCalledWith("ub-1", localToday());
    expect(router.refresh).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("form")).toBeNull();
    rerender(show(localToday()));
    expect(document.activeElement).toBe(toggle());
    await userEvent.click(toggle());
    expect(screen.getByRole("form")).toBeTruthy();
  });

  it("opens the form at once for a book tracked in this read, on where the reader was", async () => {
    vi.mocked(markReadToday).mockResolvedValue({});
    const { rerender } = render(show("2026-01-01", { progress: 25 }));
    await userEvent.click(readToday());
    // Not before the day is saved and the book refreshed.
    expect(screen.queryByRole("form")).toBeNull();
    rerender(show(localToday(), { progress: 25 }));
    expect(screen.getByRole("form", { name: "Track progress for Dune" })).toBeTruthy();
    expect(value("Page you're on")).toBe("80");
    expect(document.activeElement).toBe(toggle());
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    await expectAccessible();
    await userEvent.click(toggle());
    expect(screen.queryByRole("form")).toBeNull();
  });

  it("stays closed for a book only marked as read before, at 0%", async () => {
    vi.mocked(markReadToday).mockResolvedValue({});
    // Tracked in an earlier read, which left the way it was tracked.
    const { rerender } = render(show("2026-01-01", { progress: 0, trackBy: "PAGE" }));
    await userEvent.click(readToday());
    rerender(show(localToday(), { progress: 0, trackBy: "PAGE" }));
    expect(screen.queryByRole("form")).toBeNull();
  });

  it("doesn't open for another book picked while it's saving", async () => {
    let save: (result: object) => void = () => {};
    vi.mocked(markReadToday).mockReturnValue(new Promise((resolve) => (save = resolve)));
    const { rerender } = render(show("2026-01-01", { progress: 25 }));
    await userEvent.click(readToday());
    rerender(show(localToday(), { id: "ub-2", title: "Emma", progress: 50 }));
    await act(async () => save({}));
    expect(screen.queryByRole("form")).toBeNull();
    // Nor on coming back to the first one.
    rerender(show(localToday(), { progress: 25 }));
    expect(screen.queryByRole("form")).toBeNull();
  });

  it("closes when another book is picked, and stays closed for both", async () => {
    const { rerender } = render(show(localToday(), { progress: 25 }));
    await userEvent.click(toggle());
    expect(screen.getByRole("form")).toBeTruthy();
    // The same book refreshed isn't another one.
    rerender(show(localToday(), { progress: 30 }));
    expect(screen.getByRole("form")).toBeTruthy();
    rerender(show(localToday(), { id: "ub-2", title: "Emma", progress: 50 }));
    expect(screen.queryByRole("form")).toBeNull();
    rerender(show(localToday(), { progress: 30 }));
    expect(screen.queryByRole("form")).toBeNull();
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
  });

  it("stays closed when a tracked book's day isn't saved", async () => {
    vi.mocked(markReadToday).mockResolvedValue({ error: "No." });
    const { rerender } = render(show("2026-01-01", { progress: 25 }));
    await userEvent.click(readToday());
    rerender(show(localToday(), { progress: 25 }));
    expect(screen.queryByRole("form")).toBeNull();
  });

  it("says why when it isn't saved", async () => {
    vi.mocked(markReadToday).mockResolvedValue({
      error: "Move this book to Reading to mark it as read today.",
    });
    render(show(null));
    await userEvent.click(readToday());
    expect(toast.add).toHaveBeenCalledWith({
      description: expect.stringContaining("Move this book"),
      type: "error",
    });
    expect(router.refresh).not.toHaveBeenCalled();
  });
});
