import { describe, expect, it } from "vitest";
import { anglesAt, endsAt, fullTurn, glide, HARD, progressAtEdge, SOFT, shadesAt, stripsOf } from "@/lib/page-bend";

const edge = (progress: number, softness: number, isBack: boolean) => endsAt(progress, softness, isBack).at(-1) ?? Number.NaN;
const both = [false, true];

describe("a turning page", () => {
  it.each(both)("is flat on the right at the start and on the left at the end (back: %s)", (isBack) => {
    for (const softness of [HARD, SOFT]) {
      expect(edge(0, softness, isBack)).toBeCloseTo(1);
      expect(edge(1, softness, isBack)).toBeCloseTo(-1);
    }
  });

  it("bends, its outer edge first, while a hard cover stays in one piece", () => {
    expect(stripsOf(HARD)).toHaveLength(1);
    const on = anglesAt(0.4, SOFT, false);
    expect(on.at(-1)).toBeGreaterThan(on[0] + 1);
    const back = anglesAt(0.6, SOFT, true);
    expect(back.at(-1)).toBeLessThan(back[0] - 1);
  });

  it.each(both)("puts its edge under the finger (back: %s)", (isBack) => {
    for (const softness of [HARD, SOFT])
      for (const place of [0.9, 0.3, 0, -0.6]) expect(edge(progressAtEdge(place, softness, isBack), softness, isBack)).toBeCloseTo(place, 3);
  });

  it.each(both)("ends once out of sight when only one page is shown (back: %s)", (isBack) => {
    expect(fullTurn(SOFT, isBack, true)).toBe(1);
    const end = fullTurn(SOFT, isBack, false);
    expect(end).toBeLessThan(1);
    expect(Math.max(...endsAt(end, SOFT, isBack))).toBeLessThanOrEqual(0);
    expect(Math.max(...endsAt(end - 0.02, SOFT, isBack))).toBeGreaterThan(0);
  });

  it("has a shade without steps, and none when flat", () => {
    const shades = shadesAt(0.5, anglesAt(0.5, SOFT, false));
    shades.slice(1).forEach(({ start }, index) => {
      expect(start).toBeCloseTo(shades[index].end);
    });
    for (const { start, end } of shades) {
      expect(Math.min(start, end)).toBeGreaterThan(0);
      expect(Math.max(start, end)).toBeLessThan(0.5);
    }
    expect(shadesAt(0, anglesAt(0, SOFT, false)).every(({ start, end }) => start === 0 && end === 0)).toBe(true);
  });
});

describe("glide", () => {
  const steps = Array.from({ length: 21 }, (_, step) => step / 20);

  it.each([[0, 1, 0], [0.3, 1, 2.5], [0.6, 0, -9], [0.2, 1, -3], [0.9, 0, 0]])("goes from %s to %s at speed %s, never past either", (start, end, speed) => {
    const way = glide(start, end, speed);
    expect(way(0)).toBeCloseTo(start);
    expect(way(1)).toBeCloseTo(end);
    for (const [index, time] of steps.slice(1).entries())
      expect((way(time) - way(steps[index])) * Math.sign(end - start)).toBeGreaterThanOrEqual(-1e-9);
  });

  it("leaves faster after a faster hand", () => {
    expect(glide(0, 1, 2)(0.1)).toBeGreaterThan(glide(0, 1, 0)(0.1));
  });
});
