// The graveyard's grass (11j): blades that taper and lean, at uneven heights, drawn once
// over a width that repeats without a seam.
export const GRASS_WIDTH = 160;
export const GRASS_HEIGHT = 28;
// Where the blades grow from, a little into the earth.
const GROUND = 22;

// The earth, uneven, and level where it repeats.
export const EARTH = "M0 17Q14 14.5 30 16.5T62 16T96 17T130 15.5T160 17V28H0Z";

// From the back, darkest, to the front. `color` is its --grass-* token.
const ROWS = [
  { color: 3, count: 46, shortest: 10, tallest: 18 },
  { color: 1, count: 44, shortest: 8, tallest: 15 },
  { color: 2, count: 38, shortest: 5, tallest: 12 },
];

const round = (value: number) => Math.round(value * 10) / 10;

function drawBlades() {
  // Whole numbers only, so the server and the browser draw the same grass.
  let seed = 11;
  const between = (from: number, to: number) => {
    seed = (seed * 16807) % 2147483647;
    return from + ((seed % 1000) / 1000) * (to - from);
  };
  const blade = (x: number, width: number, height: number, lean: number) => {
    const tip = `${round(x + width / 2 + lean)} ${round(GROUND - height)}`;
    const middle = round(GROUND - height * 0.55);
    return `M${round(x)} ${GROUND}Q${round(x + lean * 0.15)} ${middle} ${tip}Q${round(x + width + lean * 0.35)} ${middle} ${round(x + width)} ${GROUND}Z`;
  };
  return ROWS.map(({ color, count, shortest, tallest }) => {
    const d = Array.from({ length: count }, (_, index) => {
      const x = (index * GRASS_WIDTH) / count + between(-1.5, 1.5);
      const [width, height, lean] = [between(1.8, 3.2), between(shortest, tallest), between(-5, 5)];
      // Again past each end, for those that lean over it.
      return [x - GRASS_WIDTH, x, x + GRASS_WIDTH]
        .filter((at) => at > -10 && at < GRASS_WIDTH + 10)
        .map((at) => blade(at, width, height, lean))
        .join("");
    }).join("");
    return { color, d };
  });
}

export const GRASS_BLADES = drawBlades();
