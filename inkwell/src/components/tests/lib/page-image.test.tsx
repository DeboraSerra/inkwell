import { act, render, waitFor } from "@testing-library/react";
import { createContext } from "modern-screenshot";
import { beforeEach, expect, it, vi } from "vitest";
import { BookCover } from "@/components/common/BookCover";
import { Button } from "@/components/ui/button";
import { drawPage } from "@/lib/page-image";
import { areShadowsUpsideDown } from "@/lib/page-shadows";

vi.mock("@/lib/page-shadows", () => ({ areShadowsUpsideDown: vi.fn() }));
vi.mock("modern-screenshot", () => ({ createContext: vi.fn(), destroyContext: vi.fn(), domToForeignObjectSvg: vi.fn(async () => document.createElementNS("http://www.w3.org/2000/svg", "svg")) }));

const png = new Blob(["png"], { type: "image/png" });
const answer = vi.fn();
const drawn = vi.fn();

beforeEach(() => {
  Object.defineProperty(document, "fonts", { configurable: true, value: { ready: Promise.resolve() } });
  // jsdom never loads an image.
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
  vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(100);
  vi.stubGlobal("fetch", answer.mockReset().mockResolvedValue({ ok: true, blob: async () => png }));
  vi.mocked(createContext).mockReset().mockResolvedValue({ drawImageCount: 0 } as never);
vi.mocked(areShadowsUpsideDown).mockReset().mockResolvedValue(false);
  drawn.mockReset();
  HTMLImageElement.prototype.decode = vi.fn(async () => {});
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ clearRect: vi.fn(), drawImage: drawn } as never);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) => done(png));
});

const show = (src: string) => {
  const { container } = render(
    <div>
      <BookCover src={src} title='Emma' width={64} height={96} lazy />
      <Button>Edit cover</Button>
    </div>,
  );
  return container.firstElementChild as HTMLElement;
};
const options = () => (vi.mocked(createContext).mock.calls[0] as unknown[])[1] as { filter: (node: Node) => boolean; fetchFn: (src: string) => Promise<string | false> };

it("reads an Amazon cover once, through the app", async () => {
  const src = "https://m.media-amazon.com/images/I/1.jpg";
  const page = show(src);
  await expect(drawPage(page)).resolves.toBe(png);
  await expect(options().fetchFn(src)).resolves.toMatch(/^data:image\/png/);
  expect(answer).toHaveBeenCalledTimes(1);
  expect(answer.mock.calls[0][0]).toBe(`/_next/image?url=${encodeURIComponent(src)}&w=256&q=75`);
  expect(page.querySelector("img")?.loading).toBe("eager");
});

it("shows the title of a cover that can't be read", async () => {
  answer.mockRejectedValue(new TypeError("blocked"));
  const src = "https://example.com/blocked.jpg";
  const page = show(src);
  await act(async () => {
    await drawPage(page);
  });
  await waitFor(() => expect(page.textContent).toContain("Emma"));
  expect(page.innerHTML).not.toContain("blocked.jpg");
  await expect(options().fetchFn(src)).resolves.toBe(false);
});

it("doesn't take an error's answer", async () => {
  answer.mockResolvedValue({ ok: false, blob: async () => png });
  const page = show("https://example.com/missing.jpg");
  await act(async () => {
    await drawPage(page);
  });
  await waitFor(() => expect(page.textContent).toContain("Emma"));
});

it("leaves the app's own files to the library, and the page's buttons out", async () => {
  const page = show("https://covers.openlibrary.org/b/id/1-M.jpg");
  await drawPage(page);
  await expect(options().fetchFn(`${location.origin}/assets/stone.svg`)).resolves.toBe(false);
  expect(answer).not.toHaveBeenCalled();
  expect(options().filter(page.querySelector("button") as Element)).toBe(false);
  expect(options().filter(page)).toBe(true);
  expect(options().filter(document.createTextNode("Emma"))).toBe(true);
});

it("fails when nothing was drawn", async () => {
  vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementation((done) => done(null));
  await expect(drawPage(show("https://covers.openlibrary.org/b/id/1-M.jpg"))).rejects.toThrow("empty");
});

it("draws once, and again a few times where pictures can be late, however many there are", async () => {
  const src = "https://covers.openlibrary.org/b/id/1-M.jpg";
  await drawPage(show(src));
  expect(drawn).toHaveBeenCalledTimes(1);
  vi.mocked(createContext).mockResolvedValue({ drawImageCount: 80 } as never);
  await drawPage(show(src));
  expect(drawn).toHaveBeenCalledTimes(12);
});

it("goes through a bitmap only where shadows would be upside down", async () => {
  const bitmap = { close: vi.fn() };
  const createImageBitmap = vi.fn(async () => bitmap);
  vi.stubGlobal("createImageBitmap", createImageBitmap);
  await drawPage(show("https://covers.openlibrary.org/b/id/1-M.jpg"));
  expect(createImageBitmap).not.toHaveBeenCalled();
  vi.mocked(areShadowsUpsideDown).mockResolvedValue(true);
  await drawPage(show("https://covers.openlibrary.org/b/id/1-M.jpg"));
  expect(drawn.mock.lastCall?.[0]).toBe(bitmap);
  expect(bitmap.close).toHaveBeenCalledTimes(1);
});
