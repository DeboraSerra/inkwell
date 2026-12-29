import type { ConfettiPiece, FireworkBurst } from "@/types/journal.type";

// How long the dots take to light up, one after another.
export const LIGHTING_MS = 1700;
const DOT_MS = 400;
const FINALE_MS = 2700;

// In all, under five seconds: longer would need a way to stop it (WCAG 2.2.2).
export const CELEBRATION_MS = LIGHTING_MS + DOT_MS + FINALE_MS;

// When each day's dot lights up: from the bottom row of the tracker to the top one.
export function dotDelays(days: readonly string[]) {
  const rowOf = (day: string) => Number(day.slice(8));
  const inOrder = days.toSorted((a, b) => rowOf(b) - rowOf(a) || a.localeCompare(b));
  return new Map(inOrder.map((day, index) => [day, Math.round((index / inOrder.length) * LIGHTING_MS)]));
}

// How many of the dots are lit by then.
export const litBy = (elapsed: number, days: number) => Math.min(days, Math.max(0, Math.ceil((elapsed / LIGHTING_MS) * days)));

// The mosaic's squares pop up one after another (11f5), and take as long as the
// dots at most: a few don't wait for each other that much.
const POP_MS = 60;
const popEvery = (count: number) => Math.min(POP_MS, LIGHTING_MS / count);
export const popDelay = (place: number, count: number) => Math.round(place * popEvery(count));

// How much sooner than the dots they're done.
export const popsSooner = (count: number) => LIGHTING_MS - count * popEvery(count);

// When the banner comes up, with the confetti.
export const bannerDelay = (count: number) => LIGHTING_MS + DOT_MS / 2 - popsSooner(count);

// A bingo's lines are drawn one after another (11g5), as long as the dots at most.
const LINE_MS = 450;
const lineEvery = (count: number) => Math.min(LINE_MS, LIGHTING_MS / count);
export const lineDelay = (place: number, count: number) => Math.round(place * lineEvery(count));
export const linesSooner = (count: number) => LIGHTING_MS - count * lineEvery(count);

const BURSTS = 9;
const SPARKS = 34;
const RISE_MS = 450;
const SPARK_MS = 1100;
// Gold and blue, from the palette.
const COLORS = ["--color-anzac-400", "--color-big-stone-400", "--color-anzac-600", "--color-big-stone-800"];

// Where and when each goes off, spread over the page from side to side.
export function planFireworks(random: () => number): FireworkBurst[] {
  return Array.from({ length: BURSTS }, (_, index) => ({
    x: 0.12 + 0.76 * (((index * 4) % BURSTS) / (BURSTS - 1)) + (random() - 0.5) * 0.06,
    y: 0.12 + random() * 0.42,
    at: LIGHTING_MS + DOT_MS / 2 + RISE_MS + (index / BURSTS) * (FINALE_MS - RISE_MS - SPARK_MS),
    color: index % COLORS.length,
    sparks: Array.from({ length: SPARKS }, (_spark, spark) => ({
      angle: ((spark + random() * 0.6) / SPARKS) * Math.PI * 2,
      speed: 0.55 + random() * 0.45,
    })),
  }));
}

// How far a spark is from the middle, from 0 to 1: fast at first, then held back.
const reach = (age: number) => 1 - (1 - age) ** 3;

// One frame of them, `elapsed` since the celebration began: each rises from the foot
// of the page as a short line, then its sparks fly off, fall a little and fade.
export function drawFireworks(context: CanvasRenderingContext2D, bursts: readonly FireworkBurst[], elapsed: number, width: number, height: number) {
  const style = getComputedStyle(context.canvas);
  const size = Math.min(width, height) * 0.3;
  context.clearRect(0, 0, width, height);
  context.lineCap = "round";
  const line = (fromX: number, fromY: number, toX: number, toY: number) => {
    context.beginPath();
    context.moveTo(fromX, fromY);
    context.lineTo(toX, toY);
    context.stroke();
  };
  for (const { x, y, at, color, sparks } of bursts) {
    const since = elapsed - at;
    if (since < -RISE_MS || since > SPARK_MS) continue;
    context.strokeStyle = style.getPropertyValue(COLORS[color]);
    const middleX = x * width;
    const middleY = y * height;
    if (since < 0) {
      const risen = (progress: number) => height - (height - middleY) * reach(Math.max(0, progress));
      const progress = 1 + since / RISE_MS;
      context.globalAlpha = 0.8;
      context.lineWidth = 2;
      line(middleX, risen(progress - 0.12), middleX, risen(progress));
      continue;
    }
    const age = since / SPARK_MS;
    context.globalAlpha = 1 - age ** 2;
    context.lineWidth = 2.5 * (1 - age * 0.6);
    for (const { angle, speed } of sparks) {
      const spot = (when: number): [number, number] => {
        const far = reach(when) * speed * size;
        return [middleX + Math.cos(angle) * far, middleY + Math.sin(angle) * far + when ** 2 * size * 0.35];
      };
      line(...spot(Math.max(0, age - 0.09)), ...spot(age));
    }
  }
  context.globalAlpha = 1;
}

const PIECES = 130;
// How fast they come down again, in page heights a second, each second.
const GRAVITY = 1.15;

// Confetti shot up from both bottom corners, once the dots are lit.
export function planConfetti(random: () => number): ConfettiPiece[] {
  return Array.from({ length: PIECES }, (_, index) => {
    const isLeft = index % 2 === 0;
    return {
      x: isLeft ? 0 : 1,
      at: LIGHTING_MS + DOT_MS / 2 + random() * 250,
      across: (isLeft ? 1 : -1) * (0.08 + random() * 0.95),
      up: 0.75 + random() * 0.65,
      spin: 4 + random() * 8,
      size: 5 + random() * 5,
      color: index % COLORS.length,
    };
  });
}

// One frame of it: each piece slows down across, goes up and falls, turning over.
export function drawConfetti(context: CanvasRenderingContext2D, pieces: readonly ConfettiPiece[], elapsed: number, width: number, height: number) {
  const style = getComputedStyle(context.canvas);
  const colors = COLORS.map((name) => style.getPropertyValue(name));
  context.clearRect(0, 0, width, height);
  for (const { x, at, across, up, spin, size, color } of pieces) {
    const seconds = (elapsed - at) / 1000;
    const y = 1 - up * seconds + (GRAVITY * seconds ** 2) / 2;
    if (seconds < 0 || y > 1.05) continue;
    context.save();
    context.translate((x + across * (1 - Math.exp(-1.6 * seconds))) * width, y * height);
    context.rotate(spin * seconds);
    context.scale(1, Math.cos(spin * 1.4 * seconds));
    context.fillStyle = colors[color];
    context.fillRect(-size / 2, -size / 3, size, size / 1.5);
    context.restore();
  }
}
