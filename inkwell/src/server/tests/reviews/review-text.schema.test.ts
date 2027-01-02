import { expect, it } from "vitest";
import type { WrittenNode } from "@/types/reviews.type";
import { isBlank, TEXT_MAX, textLength } from "@/server/reviews/review-text.rules";
import { parseReviewText, readReviewText } from "@/server/reviews/review-text.schema";

const READ = "3f2b8c1e-5a4d-4e6f-8b7a-9c0d1e2f3a4b";
// With what a node may have besides, as sent.
type Sent = WrittenNode & { attrs?: unknown; marks?: unknown };
const words = (text: string, ...marks: string[]) => ({ type: "text", text, ...(marks.length && { marks: marks.map((type) => ({ type, ...(type === "highlight" && { attrs: { color: "pink" } }) })) }) });
const paragraph = (...content: Sent[]) => ({ type: "paragraph", content });
const doc = (...content: Sent[]) => ({ type: "doc", content });
const list = (...content: Sent[]) => ({ type: "bulletList", content: [{ type: "listItem", content }] });
const nested = (depth: number): Sent => (depth ? list(nested(depth - 1)) : paragraph(words("deep")));

it("keeps every format, line and list the editor has", () => {
  const text = doc(
    { type: "heading", attrs: { level: 3 }, content: [words("Good")] },
    paragraph(words("Loved", "bold", "italic", "underline", "strike", "highlight"), { type: "hardBreak" }, words(" it")),
    { type: "paragraph" },
    list(paragraph(words("one")), list(paragraph(words("inside")))),
    { type: "orderedList", attrs: { start: 3 }, content: [{ type: "listItem", content: [paragraph(words("three"))] }] },
  );
  expect(parseReviewText(READ, text)).toEqual({ readId: READ, text });
  expect(readReviewText(text)).toEqual(text);
});

it("keeps text that looks like HTML as text", () => {
  const text = doc(paragraph(words("<script>alert(1)</script> & <b>bold</b>")));
  expect(parseReviewText(READ, text).text).toEqual(text);
});

it("leaves out what the editor doesn't write", () => {
  const sent = { ...doc({ ...paragraph({ ...words("Hi"), marks: [{ type: "bold", attrs: { style: "x" } }] }), attrs: { onclick: "x" } }), extra: 1 };
  expect(parseReviewText(READ, sent).text).toEqual(doc(paragraph(words("Hi", "bold"))));
});

it.each([
  ["a link", doc(paragraph({ ...words("Hi"), marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }))],
  ["an image", doc({ type: "image", attrs: { src: "https://a/b.png" } })],
  ["another heading", doc({ type: "heading", attrs: { level: 1 } })],
  ["HTML", "<p>Hi</p>"],
  ["nothing", undefined],
  ["lists with no end", doc(nested(500))],
])("refuses %s", (_, sent) => {
  expect(parseReviewText(READ, sent)).toEqual({ error: expect.stringContaining("couldn't be read") });
  expect(readReviewText(sent)).toBeNull();
});

it("refuses another kind of read", () => {
  expect(parseReviewText("r1", doc()).error).toBeTruthy();
});

it("takes up to the limit, counting only what's typed, and an emoji once", () => {
  const most = doc(paragraph(words("🐉".repeat(TEXT_MAX - 1), "bold"), words("a")));
  expect(textLength(most)).toBe(TEXT_MAX);
  expect(parseReviewText(READ, most).error).toBeUndefined();
  expect(parseReviewText(READ, doc(...most.content, paragraph(words("b"))))).toEqual({ error: "Use at most 10,000 characters." });
});

it("has none for a blank one", () => {
  const blank = doc({ type: "paragraph" }, paragraph(words("  "), { type: "hardBreak" }), list(paragraph()));
  expect(isBlank(blank)).toBe(true);
  expect(parseReviewText(READ, blank)).toEqual({ readId: READ, text: null });
});

it("has nothing Postgres can't store", () => {
  expect(parseReviewText(READ, doc(paragraph(words("a\0b\ud800")))).text).toEqual(doc(paragraph(words("a\uFFFDb\uFFFD"))));
});

it("takes only the highlighter's own colors, and yellow for any other", () => {
  const sent = (...attrs: unknown[]) => doc(...attrs.map((each) => paragraph({ ...words("Hi"), marks: [{ type: "highlight", ...(each !== undefined && { attrs: each }) }] })));
  expect(parseReviewText(READ, sent({ color: "blue" }, { color: "red;background:url(x)" }, undefined)).text).toEqual(sent({ color: "blue" }, { color: "yellow" }, { color: "yellow" }));
});
