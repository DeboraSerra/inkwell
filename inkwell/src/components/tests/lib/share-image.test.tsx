import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { imageName, saveFiles, shareImage } from "@/lib/share-image";

const png = new Blob(["png"], { type: "image/png" });
const files = [new File([png], "a.png"), new File([png], "b.png")];

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Object.assign(navigator, { canShare: undefined, share: undefined });
});

describe("shareImage", () => {
  const context = { fillRect: vi.fn(), drawImage: vi.fn() };
  let canvas: HTMLCanvasElement | undefined;

  beforeEach(() => {
    context.fillRect.mockReset();
    context.drawImage.mockReset();
    vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ width: 1120, height: 1504, close: vi.fn() })));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement) {
      canvas = this;
      return context as never;
    });
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((done) => done(png));
  });

  it.each([
    ["post", 1350],
    ["story", 1920],
  ] as const)("fits the whole page in a %s, in the middle", async (shape, height) => {
    await expect(shareImage(png, shape)).resolves.toBe(png);
    expect([canvas?.width, canvas?.height]).toEqual([1080, height]);
    const [, x, y, drawnWidth, drawnHeight] = context.drawImage.mock.calls[0];
    expect(drawnWidth / drawnHeight).toBeCloseTo(1120 / 1504);
    expect(Math.min(x, y)).toBeCloseTo(40);
    expect(2 * x + drawnWidth).toBeCloseTo(1080);
    expect(2 * y + drawnHeight).toBeCloseTo(height);
  });

  it("fails when the browser can't draw", async () => {
    vi.mocked(HTMLCanvasElement.prototype.toBlob).mockImplementation((done) => done(null));
    await expect(shareImage(png, "post")).rejects.toThrow();
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    await expect(shareImage(png, "post")).rejects.toThrow();
  });
});

describe("imageName", () => {
  it.each([
    ["/journal/2026", "inkwell-2026-post.png"],
    ["/journal/2026/mosaic/2", "inkwell-2026-mosaic-2-post.png"],
  ])("names %s", (path, name) => {
    expect(imageName(path, "post")).toBe(name);
  });
});

describe("saveFiles", () => {
  const clicked: string[] = [];
  const share = vi.fn();
  const onPhone = () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    Object.assign(navigator, { canShare: () => true, share: share.mockReset().mockResolvedValue(undefined) });
  };

  beforeEach(() => {
    clicked.length = 0;
    vi.useFakeTimers();
    URL.createObjectURL = vi.fn(() => "blob:1");
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this.download);
    });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("downloads each on a computer", async () => {
    await expect(saveFiles(files)).resolves.toBe(true);
    expect(clicked).toEqual(["a.png", "b.png"]);
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
  });

  it("pauses between many, which Chrome would drop", async () => {
    const saving = saveFiles(Array.from({ length: 20 }, (_, index) => new File([png], `${index}.png`)));
    expect(clicked).toHaveLength(8);
    await vi.runAllTimersAsync();
    await expect(saving).resolves.toBe(true);
    expect(clicked).toHaveLength(20);
  });

  it("opens the phone's sharing", async () => {
    onPhone();
    await expect(saveFiles(files)).resolves.toBe(true);
    expect(share).toHaveBeenCalledWith({ files });
    expect(clicked).toEqual([]);
  });

  it("saves nothing when the sharing is closed, and downloads when it can't open", async () => {
    onPhone();
    share.mockRejectedValueOnce(new DOMException("closed", "AbortError"));
    await expect(saveFiles(files)).resolves.toBe(false);
    expect(clicked).toEqual([]);
    share.mockRejectedValueOnce(new DOMException("too late", "NotAllowedError"));
    await expect(saveFiles(files)).resolves.toBe(true);
    expect(clicked).toEqual(["a.png", "b.png"]);
  });
});
