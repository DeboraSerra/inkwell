import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mosaicKey } from "@/lib/mosaic-key";

const css = readFileSync("src/app/globals.css", "utf8");
const PAPER = "#fcf6e1";
const colorsOf = (detail: string) => [...css.matchAll(new RegExp(String.raw`--mosaic-${detail}-(\d+): (#[\da-f]{6});`, "g"))].map(([, place, color]) => ({ place: Number(place), color }));

// In OKLab, where equal distances look about as different.
const lab = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
const distance = (one: string, two: string) => {
  const other = lab(two);
  return Math.hypot(...lab(one).map((value, index) => value - other[index]));
};

describe("the mosaic's colors", () => {
  const nine = Array.from({ length: 9 }, (_, index) => `Genre ${index}`);
  it.each(mosaicKey(nine))("$detail has one for each band, all different enough", ({ detail, bands }) => {
    const colors = colorsOf(detail);
    expect(colors.map(({ place }) => place)).toEqual(bands.map(({ band }) => band + 1));
    for (const [index, { color }] of colors.entries()) {
      // One too near the paper would look like a square with no book.
      expect(distance(color, PAPER), `${detail} ${index + 1} and the paper`).toBeGreaterThan(0.08);
      for (const other of colors.slice(index + 1)) {
        expect(distance(color, other.color), `${detail} ${index + 1} and ${other.place}`).toBeGreaterThan(0.05);
      }
    }
  });

  it("has one of its own for what isn't known, unlike all of them", () => {
    const [, unknown] = /--mosaic-unknown: (#[\da-f]{6});/.exec(css) ?? [];
    const others = ["month", "days", "pages", "genre"].flatMap(colorsOf).map(({ color }) => color);
    for (const color of [PAPER, ...others]) expect(distance(unknown, color), color).toBeGreaterThan(0.1);
  });
});
