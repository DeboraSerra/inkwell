import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { Thoughts } from "@/components/pages/journal/reviews/Thoughts";
import { saveReviewText } from "@/server/reviews/reviews.controller";
import type { Draft, Review, ReviewText } from "@/types/reviews.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/reviews/reviews.controller", () => ({ saveReviewText: vi.fn() }));
const written = (text: string): ReviewText => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
// The editor itself is in RichTextEditor.test.tsx: here it's a plain field.
vi.mock("next/dynamic", () => ({
  default: () => ({ label, onChange }: { label: string; onChange: (draft: Draft) => void }) => (
    <textarea aria-label={label} onChange={({ target: { value } }) => onChange({ text: written(value), length: value.length, isChanged: value !== "" })} />
  ),
}));

const REVIEW: Review = { id: "r1", title: "Emma", authors: [], coverUrl: null, genre: null, publishedYear: null, length: null, formats: [], started: null, finished: "14 Mar", rating: null, spice: null, text: null };
const sheet = () => screen.queryByRole("dialog", { name: "Thoughts" });
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const write = async (text = "Lovely.") => {
  render(<Thoughts review={REVIEW} />);
  await press("Write your thoughts");
  fireEvent.change(screen.getByLabelText("Your thoughts"), { target: { value: text } });
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(saveReviewText).mockResolvedValue({});
});

it("shows what was written with its formatting, and reads it on the sheet before changing it", async () => {
  const text: ReviewText = { type: "doc", content: [
    { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "Good" }] },
    { type: "paragraph", content: [{ type: "text", text: "<b>so</b>", marks: [{ type: "bold" }, { type: "highlight", attrs: { color: "pink" } }] }] },
    { type: "orderedList", attrs: { start: 2 }, content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "two" }] }] }] },
  ] };
  const { container } = render(<Thoughts review={{ ...REVIEW, text }} />);
  expect(container.querySelector("mark[data-color=pink] strong")?.textContent).toBe("<b>so</b>");
  expect(container.querySelector("ol")?.start).toBe(2);
  await press("Change your thoughts");
  const all = within(screen.getByRole("region", { name: "Your thoughts" }));
  expect(all.getByRole("heading", { name: "Good" })).toBeTruthy();
  await expectAccessible();
  await press("Edit");
  expect(screen.getByRole("textbox", { name: "Your thoughts" })).toBeTruthy();
  await press("Cancel");
  await waitFor(() => expect(sheet()).toBeNull());
});

it("saves what's written and closes", async () => {
  await write();
  await press("Save");
  expect(saveReviewText).toHaveBeenCalledWith("r1", written("Lovely."));
  await waitFor(() => expect(sheet()).toBeNull());
});

it("keeps what was typed when it can't be saved", async () => {
  vi.mocked(saveReviewText).mockResolvedValueOnce({ error: "Gone." }).mockRejectedValueOnce(new Error("offline"));
  await write();
  await press("Save");
  await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("Gone."));
  await press("Save");
  await waitFor(() => expect(screen.getByRole("alert").textContent).toMatch(/still here/));
  expect(screen.getByLabelText<HTMLTextAreaElement>("Your thoughts").value).toBe("Lovely.");
});

it("doesn't send a text over the limit", async () => {
  await write("a".repeat(10_001));
  expect(sheet()?.textContent).toContain("10,001/10,000");
  await press("Save");
  expect(screen.getByRole("alert").textContent).toBe("Use at most 10,000 characters.");
  expect(saveReviewText).not.toHaveBeenCalled();
});

it.each([["Cancel", () => press("Cancel")], ["Escape", () => userEvent.keyboard("{Escape}")]])("asks before losing what's written, with %s", async (_, leave) => {
  await write();
  await leave();
  expect(screen.getByRole("alertdialog", { name: "Leave without saving?" })).toBeTruthy();
  await press("Keep writing");
  await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  expect(screen.getByLabelText<HTMLTextAreaElement>("Your thoughts").value).toBe("Lovely.");
  await leave();
  await press("Don't save");
  await waitFor(() => expect(sheet()).toBeNull());
  expect(saveReviewText).not.toHaveBeenCalled();
});

it("closes without asking when nothing was written", async () => {
  render(<Thoughts review={REVIEW} />);
  await press("Write your thoughts");
  await press("Cancel");
  expect(screen.queryByRole("alertdialog")).toBeNull();
  await waitFor(() => expect(sheet()).toBeNull());
});
