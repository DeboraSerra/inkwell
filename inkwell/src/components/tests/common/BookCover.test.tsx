import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { hasRemoteMatch } from "next/dist/shared/lib/match-remote-pattern";
import nextConfig from "../../../../next.config";
import { BookCover } from "@/components/common/BookCover";
import { expectAccessible } from "../a11y";

// Next's Image as a marked <img>, so a test can tell it from the plain one.
vi.mock("next/image", () => ({
  default: ({ src, loading, onError, onLoad, ref }: { src: string; loading?: "lazy"; onError?: () => void; onLoad?: () => void; ref?: unknown }) => (
    // biome-ignore lint/performance/noImgElement: a stand-in for next/image
    <img data-optimized='' alt='' src={src} loading={loading} onError={onError} onLoad={onLoad} ref={ref as never} />
  ),
}));

const image = () => document.querySelector("img") as HTMLImageElement;
const show = (src?: string | null, lazy?: boolean) =>
  render(<BookCover src={src} width={64} height={96} lazy={lazy} />);

describe("BookCover", () => {
  it.each([undefined, null, ""])("shows the placeholder without a cover (%s)", (src) => {
    show(src);
    expect(image().getAttribute("src")).toBe("/assets/cover-placeholder.jpg");
  });

  it.each(["https://covers.openlibrary.org/b/id/1-M.jpg", "https://books.google.com/books/content?id=x"])(
    "sends the allowed host %s through the image optimizer",
    (src) => {
      show(src);
      expect(image().hasAttribute("data-optimized")).toBe(true);
      expect(image().getAttribute("src")).toBe(src);
    },
  );

  // next/image throws for an address the config doesn't allow, taking the page with it.
  it.each([
    ["https://books.google.com/books/content?id=x&img=1", true],
    ["https://books.google.com/books/publisher/content?id=x&img=1&source=gbs_api", true],
    ["https://covers.openlibrary.org/b/id/1-M.jpg", true],
    ["https://books.google.com/books?id=x", false],
    ["https://covers.openlibrary.org/b/id/1-M.jpg?default=false", false],
    ["https://covers.openlibrary.org/a/id/1-M.jpg", false],
  ])("uses the optimizer only where next.config allows it (%s)", (src, optimized) => {
    show(src);
    expect(hasRemoteMatch([], nextConfig.images?.remotePatterns ?? [], new URL(src))).toBe(optimized);
    expect(image().hasAttribute("data-optimized")).toBe(optimized);
    expect(image().getAttribute("src")).toBe(src);
  });

  it("shows a cover from another https host as a plain image with no referrer", async () => {
    show("https://m.media-amazon.com/images/I/1.jpg");
    expect(image().hasAttribute("data-optimized")).toBe(false);
    expect(image().getAttribute("src")).toBe("https://m.media-amazon.com/images/I/1.jpg");
    expect(image().getAttribute("referrerpolicy")).toBe("no-referrer");
    await expectAccessible();
  });

  // What's typed into the cover field is shown as it's typed, so only https.
  it.each(["http://covers.openlibrary.org/b/id/1-M.jpg", "not a url", "javascript:alert(1)", "data:image/png;base64,AA"])(
    "shows the placeholder for a cover that isn't https (%s)",
    (src) => {
      show(src);
      expect(image().getAttribute("src")).toBe("/assets/cover-placeholder.jpg");
    },
  );

  it("falls back to the placeholder when a cover fails to load", () => {
    show("https://m.media-amazon.com/images/I/1.jpg");
    fireEvent.error(image());
    expect(image().getAttribute("src")).toBe("/assets/cover-placeholder.jpg");
  });

  it("gives a new cover its own chance after one failed", () => {
    const { rerender } = show("https://m.media-amazon.com/images/I/1.jpg");
    fireEvent.error(image());
    rerender(<BookCover src='https://m.media-amazon.com/images/I/2.jpg' width={64} height={96} />);
    expect(image().getAttribute("src")).toBe("https://m.media-amazon.com/images/I/2.jpg");
  });

  describe("without a real cover", () => {
    const PLACEHOLDER = "/assets/cover-placeholder.jpg";
    const AMAZON_ICON = "https://images-na.ssl-images-amazon.com/images/G/01/digital/fiona/myx/MYX-Docs-Icons-02.SX150.png";
    const REAL = "https://m.media-amazon.com/images/I/1.jpg";
    const titled = (src: string | null) => render(<BookCover src={src} title='Dune' width={64} height={96} />);
    const load = (naturalWidth: number) => {
      Object.defineProperty(image(), "naturalWidth", { value: naturalWidth, configurable: true });
      fireEvent.load(image());
    };

    it.each([null, AMAZON_ICON])("writes it without a real cover (%s)", async (src) => {
      titled(src);
      expect(image().getAttribute("src")).toBe(PLACEHOLDER);
      expect(screen.getByText("Dune")).toBeTruthy();
      await expectAccessible();
    });

    it("writes it when the cover fails, or is a single pixel", () => {
      const { unmount } = titled(REAL);
      fireEvent.error(image());
      expect(screen.getByText("Dune")).toBeTruthy();
      unmount();
      titled("https://covers.openlibrary.org/b/id/1-M.jpg");
      load(1);
      expect(image().getAttribute("src")).toBe(PLACEHOLDER);
      expect(screen.getByText("Dune")).toBeTruthy();
    });

    it("leaves a real cover alone", () => {
      titled(REAL);
      load(128);
      expect(image().getAttribute("src")).toBe(REAL);
      expect(screen.queryByText("Dune")).toBeNull();
    });

    it("shows the placeholder alone without a title", () => {
      const { unmount } = show(AMAZON_ICON);
      expect(image().getAttribute("src")).toBe(PLACEHOLDER);
      unmount();
      show(REAL);
      load(1);
      expect(image().getAttribute("src")).toBe(PLACEHOLDER);
      expect(document.body.textContent).toBe("");
    });
  });

  it("loads lazily when asked", () => {
    show("https://m.media-amazon.com/images/I/1.jpg", true);
    expect(image().getAttribute("loading")).toBe("lazy");
  });
});
