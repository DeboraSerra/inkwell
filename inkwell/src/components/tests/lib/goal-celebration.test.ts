import { describe, expect, it, vi } from "vitest";
import { CELEBRATION_MS, dotDelays, drawConfetti, drawFireworks, LIGHTING_MS, lineDelay, linesSooner, litBy, planConfetti, planFireworks, popDelay, popsSooner } from "@/lib/goal-celebration";

it("lights the days up from none to all", () => {
  expect([litBy(0, 200), litBy(LIGHTING_MS / 2, 200), litBy(LIGHTING_MS, 200), litBy(LIGHTING_MS * 2, 200)]).toEqual([0, 100, 200, 200]);
});

it("lights the bottom row first, from January, and the top one last", () => {
  const delays = dotDelays(["2026-01-01", "2026-01-31", "2026-02-15", "2026-03-31"]);
  expect([...delays.keys()]).toEqual(["2026-01-31", "2026-03-31", "2026-02-15", "2026-01-01"]);
  expect([...delays.values()]).toEqual([0, 0.25, 0.5, 0.75].map((part) => part * LIGHTING_MS));
  expect(dotDelays([]).size).toBe(0);
});

it("draws a bingo's lines one after another, in the time of the dots at most", () => {
  expect([0, 1].map((place) => lineDelay(place, 2))).toEqual([0, 450]);
  expect(linesSooner(2)).toBe(LIGHTING_MS - 900);
  expect(lineDelay(11, 12)).toBeLessThan(LIGHTING_MS);
  expect(linesSooner(12)).toBeCloseTo(0);
});

it("ends within five seconds", () => {
  expect(CELEBRATION_MS).toBeLessThan(5000);
});

describe("the fireworks", () => {
  const drawn = (elapsed: number) => {
    vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: (name: string) => name }));
    const context = { canvas: {}, clearRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn() };
    drawFireworks(context as unknown as CanvasRenderingContext2D, planFireworks(() => 0.5), elapsed, 300, 400);
    vi.unstubAllGlobals();
    return context;
  };

  it("go off on the page, after the dots, and are over by the end", () => {
    for (const random of [() => 0, () => 0.999]) {
      for (const { x, y, at } of planFireworks(random)) {
        expect(Math.min(x, y)).toBeGreaterThan(0);
        expect(Math.max(x, y)).toBeLessThan(1);
        expect(at).toBeGreaterThan(LIGHTING_MS);
      }
    }
    expect(drawn(LIGHTING_MS / 2).stroke).not.toHaveBeenCalled();
    expect(drawn(CELEBRATION_MS).stroke).not.toHaveBeenCalled();
  });

  it("rise as one line, then burst into sparks", () => {
    const [first] = planFireworks(() => 0.5);
    expect(drawn(first.at - 400).stroke).toHaveBeenCalledTimes(1);
    expect(drawn(first.at + 10).stroke.mock.calls.length).toBeGreaterThan(first.sparks.length - 1);
  });
});

describe("the confetti", () => {
  // Where each piece is drawn, on a page of 300 by 400.
  const drawn = (elapsed: number, random: () => number) => {
    vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: (name: string) => name }));
    const context = { canvas: {}, clearRect: vi.fn(), save: vi.fn(), restore: vi.fn(), translate: vi.fn(), rotate: vi.fn(), scale: vi.fn(), fillRect: vi.fn() };
    drawConfetti(context as unknown as CanvasRenderingContext2D, planConfetti(random), elapsed, 300, 400);
    vi.unstubAllGlobals();
    return context.translate.mock.calls as [number, number][];
  };

  it("goes up from both corners after the dots, stays on the page and is gone by the end", () => {
    for (const random of [() => 0, () => 0.999]) {
      expect(drawn(LIGHTING_MS, random)).toEqual([]);
      const flying = drawn(LIGHTING_MS + 1000, random);
      expect(flying.length).toBe(planConfetti(random).length);
      for (const [x, y] of flying) {
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(300);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(400);
      }
      expect(drawn(CELEBRATION_MS, random)).toEqual([]);
    }
  });
});

describe("the mosaic's squares", () => {
  it("take as long as the dots when they're many, and less when they're few", () => {
    expect(popDelay(87, 88)).toBeLessThan(LIGHTING_MS);
    expect(popsSooner(88)).toBeCloseTo(0);
    expect(popDelay(1, 5)).toBe(60);
    expect(popsSooner(5)).toBe(LIGHTING_MS - 300);
  });
});
