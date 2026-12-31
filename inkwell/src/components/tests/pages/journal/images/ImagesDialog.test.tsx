import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ImagesDialog } from "@/components/pages/journal/images/ImagesDialog";
import { toast } from "@/components/ui/toast";
import { saveFiles, shareImage } from "@/lib/share-image";
import type { DrawingMessage } from "@/types/journal.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("@/lib/share-image", async (original) => ({ ...(await original<object>()), shareImage: vi.fn(), saveFiles: vi.fn() }));

const PAGES = [
  { path: "/journal/2026", title: "Cover" },
  { path: "/journal/2026/tbr", title: "TBR tracker" },
  { path: "/journal/2026/mosaic/2", title: "Reading mosaic, page 2" },
];
const blob = new Blob(["page"], { type: "image/png" });

beforeEach(() => {
  let count = 0;
  URL.createObjectURL = vi.fn(() => `blob:${++count}`);
  URL.revokeObjectURL = vi.fn();
  vi.mocked(shareImage).mockReset().mockResolvedValue(blob);
  vi.mocked(saveFiles).mockReset().mockResolvedValue(true);
  vi.mocked(toast.add).mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

const frame = () => document.querySelector("iframe") as HTMLIFrameElement;
const hear = (data: DrawingMessage, init: MessageEventInit = {}) =>
  act(() => {
    globalThis.dispatchEvent(new MessageEvent("message", { data, origin: location.origin, source: frame().contentWindow, ...init }));
  });
const open = async (path = "/journal/2026/tbr") => {
  const user = userEvent.setup();
  render(<ImagesDialog year={2026} path={path} />);
  await user.click(screen.getByRole("button", { name: "Save pages as images" }));
  await screen.findByRole("dialog", { name: "Save pages as images" });
  return user;
};
const page = (name: string) => screen.getByRole("button", { name });
const isPicked = (name: string) => page(name).getAttribute("aria-pressed") === "true";

it("opens a hidden copy of the year, on the open page", async () => {
  await open();
  expect(frame().getAttribute("src")).toBe("/journal-images/2026#%2Fjournal%2F2026%2Ftbr");
  expect(screen.getByRole("status").textContent).toBe("Opening your notebook…");
  await expectAccessible();
});

it("shows a miniature of each page as it's drawn, with the open one picked", async () => {
  await open();
  hear({ kind: "pages", pages: PAGES });
  expect(within(screen.getByRole("list", { name: "Pages" })).getAllByRole("button").map((it) => it.textContent)).toEqual(PAGES.map(({ title }) => title));
  expect(isPicked("TBR tracker")).toBe(true);
  expect(isPicked("Cover")).toBe(false);
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(page("Preparing…").getAttribute("aria-disabled")).toBe("true");
  hear({ kind: "page", path: PAGES[1].path, blob });
  expect(page("TBR tracker").querySelector("img")?.getAttribute("src")).toBe("blob:1");
  expect(screen.getByRole("status").textContent).toBe("1 of 3 pages ready");
  expect(page("Save 1 image")).toBeTruthy();
  await expectAccessible();
});

it("saves the picked pages in the shape chosen, with the keyboard", async () => {
  const user = await open();
  hear({ kind: "pages", pages: PAGES });
  for (const { path } of PAGES) hear({ kind: "page", path, blob });
  expect(screen.getByRole("status").textContent).toBe("Every page is ready");
  page("Reading mosaic, page 2").focus();
  await user.keyboard(" ");
  await user.click(screen.getByRole("radio", { name: "Story (9:16)" }));
  page("Save 2 images").focus();
  await user.keyboard("{Enter}");
  await waitFor(() => expect(saveFiles).toHaveBeenCalled());
  expect(vi.mocked(saveFiles).mock.calls[0][0].map(({ name }) => name)).toEqual(["inkwell-2026-tbr-story.png", "inkwell-2026-mosaic-2-story.png"]);
  expect(shareImage).toHaveBeenCalledWith(blob, "story");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(3);
});

it("picks every page, or none", async () => {
  const user = await open();
  hear({ kind: "pages", pages: PAGES });
  await user.click(page("Pick all"));
  expect(PAGES.every(({ title }) => isPicked(title))).toBe(true);
  await user.click(page("Pick none"));
  expect(PAGES.some(({ title }) => isPicked(title))).toBe(false);
  await user.click(page("Save 0 images"));
  expect(saveFiles).not.toHaveBeenCalled();
});

it("says which page couldn't be drawn, and doesn't save it", async () => {
  const user = await open();
  hear({ kind: "pages", pages: PAGES });
  hear({ kind: "failed", path: PAGES[1].path });
  const failed = screen.getByRole("button", { name: /^This page couldn’t be drawn/ });
  await user.click(failed);
  expect(failed.getAttribute("aria-pressed")).toBe("false");
  expect(page("Save 0 images")).toBeTruthy();
  await expectAccessible();
});

it("stays open when the phone's sharing is closed, and says when saving fails", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const user = await open();
  hear({ kind: "pages", pages: PAGES });
  hear({ kind: "page", path: PAGES[1].path, blob });
  vi.mocked(saveFiles).mockResolvedValueOnce(false);
  await user.click(page("Save 1 image"));
  await waitFor(() => expect(saveFiles).toHaveBeenCalledTimes(1));
  expect(screen.getByRole("dialog")).toBeTruthy();
  vi.mocked(shareImage).mockRejectedValueOnce(new Error("no canvas"));
  await user.click(page("Save 1 image"));
  await waitFor(() => expect(toast.add).toHaveBeenCalledWith(expect.objectContaining({ type: "error" })));
  expect(screen.getByRole("dialog")).toBeTruthy();
});

it("only listens to its own copy", async () => {
  await open();
  hear({ kind: "pages", pages: PAGES }, { origin: "https://example.com" });
  hear({ kind: "pages", pages: PAGES }, { source: globalThis.window });
  expect(within(screen.getByRole("list", { name: "Pages" })).queryAllByRole("button")).toHaveLength(0);
});

it("says so when the copy doesn't open", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["setTimeout", "clearTimeout"] });
  await open();
  act(() => vi.advanceTimersByTime(30_000));
  expect(screen.getByRole("alert").textContent).toContain("couldn’t be opened");
});
