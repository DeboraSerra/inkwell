import { expect, it } from "vitest";
import { journalFlight } from "@/lib/journal-flight";

const cover = { left: 500, top: 100, width: 400, height: 600 };
const notebook = { left: 300, top: 90, width: 800, height: 660 };
const picture = { left: 100, top: 500, width: 200, height: 80 };
const foot = { left: 0.25, right: 0.75, bottom: 0.75, thick: 0.25, tilt: 90, turn: 0 };

it("starts with its foot over the picture's, as wide and as thick", () => {
  const { origin, thickness, frames } = journalFlight(picture, foot, cover, notebook);
  expect(origin).toBe("400.0px 310.0px");
  // Lying flat, its foot is 300px nearer than the middle of its cover: 4000 / 3700 bigger.
  expect(frames[0].transform).toBe("translate(-500.0px, 140.0px) scale(0.2312) perspective(4000px) rotateX(90deg) rotateZ(0deg) scaleZ(1)");
  expect(thickness).toBeCloseTo(80);
});

it("ends where the notebook is, standing", () => {
  expect(journalFlight(picture, foot, cover, notebook).frames.at(-1)?.transform).toMatch(/^translate\(0px, 0px\) scale\(1\) .* rotateX\(0deg\) rotateZ\(0deg\)/);
});

it("shows its spine when it lies turned, and still covers the picture's foot", () => {
  const turned = journalFlight(picture, { ...foot, turn: -20 }, cover, notebook);
  expect(turned.frames[0].transform).toContain("rotateZ(-20deg)");
  expect(turned.frames[0].transform).not.toBe(journalFlight(picture, foot, cover, notebook).frames[0].transform);
});
