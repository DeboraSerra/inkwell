import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EditReadsDialog } from "@/components/pages/books/details/EditReadsDialog";
import { toast } from "@/components/ui/toast";
import { editBookReads } from "@/server/library/library.controller";
import type { BookDetails } from "@/types/books.type";
import { expectAccessible } from "../../../a11y";
import { bookWith } from "../shelves/shelf-fixtures";

vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("@/server/library/library.controller", () => ({ editBookReads: vi.fn() }));
const save = vi.mocked(editBookReads);

const book: BookDetails = {
  ...bookWith("ub-1", { title: "Dune", status: "READING" }),
  source: "MANUAL",
  addedAt: new Date("2025-01-01T00:00:00Z"),
  editions: [],
  hasOwnDetails: false,
  reads: [
    { id: "open", outcome: null, started: { date: new Date("2026-11-28T00:00:00Z"), precision: "DAY" } },
    {
      id: "dnf",
      outcome: "DNF",
      started: { date: new Date("2026-11-01T00:00:00Z"), precision: "DAY" },
      ended: { date: new Date("2026-11-20T00:00:00Z"), precision: "DAY" },
    },
    { id: "done", outcome: "FINISHED", ended: { date: new Date("2019-01-01T00:00:00Z"), precision: "YEAR" } },
  ],
};

const show = () => {
  const onOpenChange = vi.fn();
  const onSaved = vi.fn();
  render(<EditReadsDialog book={book} open onOpenChange={onOpenChange} onSaved={onSaved} />);
  return { onOpenChange, onSaved };
};
// The dialog is in a portal, so its fields are found in the document by name.
const input = (name: string) => document.querySelector<HTMLInputElement>(`input[name="${name}"]`);
const sentBy = () => save.mock.calls[0][1];

beforeEach(() => {
  vi.clearAllMocks();
});

describe("EditReadsDialog", () => {
  it("shows every read with its dates, and an end only for reads that ended", async () => {
    show();
    expect(input("read1StartedDay")?.value).toBe("28");
    expect(input("read1EndedDay")).toBeNull();
    expect(input("read2EndedDay")?.value).toBe("20");
    expect(input("read3EndedYear")?.value).toBe("2019");
    expect(input("read3EndedMonth")?.value).toBe("");
    await expectAccessible();
  });

  it("saves every read by its id, then closes and reloads", async () => {
    save.mockResolvedValue({});
    const { onOpenChange, onSaved } = show();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    const sent = sentBy();
    expect(save.mock.calls[0][0]).toBe("ub-1");
    expect([sent.get("read1Id"), sent.get("read2Id"), sent.get("read3Id")]).toEqual(["open", "dnf", "done"]);
    expect(sent.get("read2EndedDay")).toBe("20");
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(toast.add).toHaveBeenCalledWith({ description: "Read dates saved." });
  });

  it("adds an earlier finished read with +, sent without an id", async () => {
    save.mockResolvedValue({});
    show();
    await userEvent.click(screen.getByRole("button", { name: "Add another read" }));
    await userEvent.type(input("read4EndedYear") as HTMLInputElement, "2015");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(sentBy().get("read4Id")).toBeNull();
    expect(sentBy().get("read4EndedYear")).toBe("2015");
  });

  it("deletes a finished or DNF read on Save, but offers no delete for the current read", async () => {
    save.mockResolvedValue({});
    show();
    const deletes = screen.getAllByRole("button", { name: /^Delete the / });
    expect(deletes.map((button) => button.getAttribute("aria-label"))).toEqual([
      "Delete the DNF read 1 November → 20 November 2026",
      "Delete the finished read 2019",
    ]);
    await userEvent.click(deletes[0]);
    expect(input("read2StartedDay")).toBeNull();
    // Focus stays in the dialog, on the + button.
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("Add another read"));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(sentBy().get("read2Id")).toBe("dnf");
    expect(sentBy().get("read2Delete")).toBe("1");
    expect(sentBy().get("read3Delete")).toBeNull();
  });

  it("drops an added read on its delete", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Add another read" }));
    expect(input("read4EndedYear")).not.toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Delete new read 1" }));
    expect(input("read4EndedYear")).toBeNull();
  });

  it("keeps the dialog open with the server's message", async () => {
    save.mockResolvedValue({ error: "Read 2: the start date can't be after the end date." });
    const { onOpenChange, onSaved } = show();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Read 2: the start date can't be after the end date.");
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
    expect(onSaved).not.toHaveBeenCalled();
  });
});
