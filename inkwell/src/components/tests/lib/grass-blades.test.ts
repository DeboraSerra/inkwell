import { expect, it } from "vitest";
import { GRASS_BLADES, GRASS_HEIGHT } from "@/lib/grass-blades";

it("draws every row of blades within its height", () => {
  expect(GRASS_BLADES.map(({ color }) => color)).toEqual([3, 1, 2]);
  for (const { d } of GRASS_BLADES) {
    expect(d).toMatch(/^(M[-\d. ]+(Q[-\d. ]+){2}Z)+$/);
    const heights = [...d.matchAll(/[MQ ][-\d.]+ ([-\d.]+)/g)].map(([, y]) => Number(y));
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...heights)).toBeLessThanOrEqual(GRASS_HEIGHT);
  }
});
