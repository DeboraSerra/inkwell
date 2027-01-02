import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The notebook's colors as globals.css gives them: the light theme's, then its own.
const css = readFileSync("src/app/globals.css", "utf8");
const tokens = new Map<string, string>();
const read = (block: string) => {
  for (const [, name, value] of block.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)) tokens.set(name, value.trim());
};
const blockAfter = (selector: string) => {
  const from = css.indexOf(selector);
  expect(from, selector).toBeGreaterThan(-1);
  return css.slice(from, css.indexOf("\n}", from));
};
read(blockAfter("@theme {\n  --color-big-stone-50"));
read(blockAfter(":root,\n.notebook {"));
read(blockAfter("*/\n.notebook {"));

const fromHex = (hex: string) =>
  [1, 3, 5].map((at) => {
    const channel = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });

const fromOklch = (text: string) => {
  const [l, c, hue] = (text.match(/[\d.]+/g) ?? []).map(Number);
  const [a, b] = [c * Math.cos((hue * Math.PI) / 180), c * Math.sin((hue * Math.PI) / 180)];
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ].map((channel) => Math.min(Math.max(channel, 0), 1));
};

const luminance = (token: string): number => {
  const value = tokens.get(token) ?? "";
  const other = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
  if (other) return luminance(other);
  expect(value, token).toMatch(/^(#[\da-f]{6}|oklch\([\d. ]+\))$/i);
  const [r, g, b] = value.startsWith("#") ? fromHex(value) : fromOklch(value);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (one: string, two: string) => {
  const [light, dark] = [luminance(one), luminance(two)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
};

describe("the notebook's colors", () => {
  it.each([
    ["--foreground", "--background"],
    ["--muted-foreground", "--background"],
    ["--accent", "--background"],
    ["--destructive", "--background"],
    ["--primary", "--background"],
    ["--foreground", "--card"],
    ["--muted-foreground", "--muted"],
    ["--primary-foreground", "--primary"],
    ["--secondary-foreground", "--secondary"],
    ["--accent-foreground", "--accent"],
    ["--chip-selected-foreground", "--chip-selected"],
  ])("%s can be read on %s", (text, behind) => {
    expect(contrast(text, behind)).toBeGreaterThanOrEqual(4.5);
  });

  // Yellow is the titles' highlighter, which is see-through.
  it.each(["orange", "pink", "green", "blue"])("text can be read on the %s highlighter", (color) => {
    expect(contrast("--foreground", `--highlight-${color}`)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Array.from({ length: 12 }, (_, index) => index + 1))("month %i can be read on the matrix", (month) => {
    expect(contrast(`--matrix-text-${month}`, `--matrix-month-${month}`)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["--card-paper", "--card-paper-aged"])("a library card's %s can be read, with its stamps", (paper) => {
    for (const text of ["--foreground", "--muted-foreground", "--stamp-1", "--stamp-2", "--stamp-3"]) expect(contrast(text, paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("--star", paper)).toBeGreaterThanOrEqual(3);
    expect(contrast("--spice", paper)).toBeGreaterThanOrEqual(3);
  });

  it.each(["--card-rule", "--stamp-1", "--stamp-3"])("a passport stamp in %s can be read", (ink) => {
    expect(contrast(ink, "--background")).toBeGreaterThanOrEqual(4.5);
  });

  it.each([1, 2, 3])("stone %i can be read", (stone) => {
    expect(contrast("--foreground", `--stone-${stone}`)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([1, 2, 3])("sticky note %i can be read", (note) => {
    expect(contrast("--foreground", `--note-${note}`)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([1, 2, 3, 4])("the writing of year %i can be read on its book", (year) => {
    expect(contrast(`--year-writing-${year}`, `--year-spine-${year}`)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["--input", "--ring", "--chip-border", "--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5"])(
    "%s stands out from the paper",
    (token) => {
      expect(contrast(token, "--background")).toBeGreaterThanOrEqual(3);
    },
  );
});
