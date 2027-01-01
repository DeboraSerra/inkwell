import { render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PageDrawer } from "@/components/pages/journal/images/PageDrawer";
import { drawPage } from "@/lib/page-image";

vi.mock("@/lib/page-image", () => ({ drawPage: vi.fn() }));

const blob = new Blob(["page"]);
const postMessage = vi.fn();
const pages = (
  <PageDrawer>
    <div data-image='/journal/2026' data-name='Cover' />
    <div data-image='/journal/2026/tbr' data-name='TBR tracker' />
  </PageDrawer>
);
const told = () => postMessage.mock.calls.map(([message]) => message);

beforeEach(() => {
  postMessage.mockReset();
  vi.mocked(drawPage).mockReset().mockResolvedValue(blob);
});
afterEach(() => {
  vi.unstubAllGlobals();
  location.hash = "";
});

it("lists its pages, then draws each, the one asked for first", async () => {
  vi.stubGlobal("parent", { postMessage });
  location.hash = `#${encodeURIComponent("/journal/2026/tbr")}`;
  render(pages);
  await waitFor(() => expect(postMessage).toHaveBeenCalledTimes(3));
  expect(told()).toEqual([
    { kind: "pages", pages: [{ path: "/journal/2026", title: "Cover" }, { path: "/journal/2026/tbr", title: "TBR tracker" }] },
    { kind: "page", path: "/journal/2026/tbr", blob },
    { kind: "page", path: "/journal/2026", blob },
  ]);
  expect(postMessage.mock.calls.every(([, origin]) => origin === location.origin)).toBe(true);
});

it("goes on after a page that can't be drawn", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("parent", { postMessage });
  vi.mocked(drawPage).mockRejectedValueOnce(new Error("too big"));
  render(pages);
  await waitFor(() => expect(postMessage).toHaveBeenCalledTimes(3));
  expect(told().slice(1).map(({ kind }) => kind)).toEqual(["failed", "page"]);
});

it("stops when it's closed", async () => {
  vi.stubGlobal("parent", { postMessage });
  render(pages).unmount();
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(drawPage).toHaveBeenCalledTimes(1);
  expect(told()).toHaveLength(1);
});

it("draws nothing when it's opened by itself", () => {
  render(pages);
  expect(drawPage).not.toHaveBeenCalled();
});
