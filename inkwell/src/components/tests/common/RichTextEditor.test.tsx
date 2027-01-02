import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { RichTextEditor } from "@/components/common/RichTextEditor";
import { parseReviewText } from "@/server/reviews/review-text.schema";
import type { ReviewText } from "@/types/reviews.type";
import { expectAccessible } from "../a11y";

const READ = "3f2b8c1e-5a4d-4e6f-8b7a-9c0d1e2f3a4b";
const TEXT: ReviewText = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Lovely." }] }] };

// jsdom has no layout, and the editor scrolls to where it's written.
Range.prototype.getClientRects = () => Object.assign([new DOMRect()], { item: () => null }) as unknown as DOMRectList;
Range.prototype.getBoundingClientRect = () => new DOMRect();

it.each(["Heading", "Bulleted list", "Numbered list"])("writes a %s the server accepts, and undoes it", async (name) => {
  const onChange = vi.fn();
  render(<RichTextEditor initial={TEXT} label='Your thoughts' onChange={onChange} />);
  expect(screen.getByRole("textbox", { name: "Your thoughts" }).textContent).toBe("Lovely.");
  const button = screen.getByRole("button", { name });
  await userEvent.click(button);
  await waitFor(() => expect(button.getAttribute("aria-pressed")).toBe("true"));
  const draft = onChange.mock.lastCall?.[0];
  expect(draft).toMatchObject({ length: 7, isChanged: true });
  expect(draft.text).not.toEqual(TEXT);
  expect(parseReviewText(READ, draft.text).text).toEqual(expect.objectContaining({ type: "doc" }));
  await expectAccessible();
  await userEvent.click(screen.getByRole("button", { name: "Undo" }));
  expect(onChange.mock.lastCall?.[0]).toMatchObject({ isChanged: false, text: TEXT });
});

it("highlights in the color chosen, changes it and takes it away", async () => {
  const onChange = vi.fn();
  render(<RichTextEditor initial={TEXT} label='Your thoughts' onChange={onChange} />);
  const field = screen.getByRole("textbox", { name: "Your thoughts" });
  act(() => field.focus());
  await userEvent.keyboard("{Control>}a{/Control}");
  const choose = async (from: string, color: string) => {
    await userEvent.click(screen.getByRole("button", { name: from }));
    await expectAccessible();
    await userEvent.click(screen.getByRole("button", { name: color }));
  };
  await choose("Highlight", "pink");
  expect(field.querySelector("mark")?.dataset.color).toBe("pink");
  await choose("Highlight, pink", "blue");
  const { text } = onChange.mock.lastCall?.[0] ?? {};
  expect(text.content[0].content).toEqual([{ type: "text", text: "Lovely.", marks: [{ type: "highlight", attrs: { color: "blue" } }] }]);
  expect(parseReviewText(READ, text).text).toEqual(text);
  await choose("Highlight, blue", "No highlight");
  expect(field.querySelector("mark")).toBeNull();
});
