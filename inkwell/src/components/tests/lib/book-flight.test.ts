import { describe, expect, it } from "vitest";
import { bookFlight, shelfSpot } from "@/lib/book-flight";

const standing = { x: 200, y: 180, length: 96, thickness: 32, turn: 0, isFacingOut: false };

describe("bookFlight", () => {
  it.each([
    [1440, 900, false],
    [1024, 768, false],
    [768, 1024, false],
    [844, 390, false],
    [390, 844, true],
    [320, 568, true],
  ])("fits an open book in a window of %i by %i", (width, height, isOnePage) => {
    const flight = bookFlight(standing, { width, height });
    expect(flight.isOnePage).toBe(isOnePage);
    expect(flight.hasCardInCover).toBe(!isOnePage && height > 390);
    expect(flight.width * (isOnePage ? 1 : 2)).toBeLessThan(width);
    expect(flight.height).toBeLessThan(height - 60);
  });

  it("leaves with its back to the reader, at the size it had, and ends open", () => {
    const { frames, coverFrames, height, depth } = bookFlight(standing, { width: 1440, height: 900 });
    expect(frames[0]).toContain(`translate(200.0px, ${(180 - height / 2).toFixed(1)}px) rotate(0deg) scale(${(32 / depth).toFixed(4)}, ${(96 / height).toFixed(4)})`);
    expect(frames[0]).toContain("rotateY(90deg)");
    expect(frames.at(-1)).toContain("rotateY(0deg)");
    expect(coverFrames.map((frame) => frame.includes("rotateY(-180deg)"))).toEqual([false, false, false, true]);
  });

  it("starts from its cover when that's what shows", () => {
    const { frames, width } = bookFlight({ ...standing, thickness: 66, isFacingOut: true }, { width: 1440, height: 900 });
    expect(frames[0]).toContain(`translate(167.0px`);
    expect(frames[0]).toContain(`scale(${(66 / width).toFixed(4)}`);
    expect(frames[0]).toContain("rotateY(0deg)");
  });
});

it("knows how a book lies or leans on its shelf", () => {
  const place = { offsetWidth: 90, offsetHeight: 30, getBoundingClientRect: () => ({ left: 0, top: 0, width: 90, height: 30 }) } as HTMLElement;
  expect(shelfSpot(place, { look: "lying", lean: 0 })).toMatchObject({ length: 90, thickness: 30, turn: -90 });
  expect(shelfSpot(place, { look: "spine", lean: 9 })).toMatchObject({ length: 30, thickness: 90, turn: 9 });
});
