// How a page bends while it turns. It's cut into upright strips, from the spine
// to its outer edge, each at its own angle. Progress goes from 0, flat on the
// right, to 1, flat on the left.

const STRIPS = 16;

// How far the outer edge gets ahead of the spine. A hard cover doesn't bend, so
// it stays in one piece.
export const SOFT = 0.5;
export const HARD = 0;

export const stripsOf = (softness: number) =>
  Array.from({ length: softness === HARD ? 1 : STRIPS }, (_, index) => index);

const smooth = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

// The angle of each strip, in radians. The outer edge leads both ways, so a
// page going back bends the other way.
export const anglesAt = (progress: number, softness: number, isBack: boolean) => {
  const p = isBack ? 1 - progress : progress;
  return stripsOf(softness).map((index, _, { length }) => {
    const fromEdge = 1 - (index + 0.5) / length;
    const turned = Math.PI * smooth(p * (1 + softness) - softness * fromEdge);
    return isBack ? Math.PI - turned : turned;
  });
};

// Where each strip ends: 1 is a page's width to the right of the spine, -1 to
// the left. The last is the page's outer edge.
export const endsAt = (progress: number, softness: number, isBack: boolean) => {
  let x = 0;
  return anglesAt(progress, softness, isBack).map((angle, _, { length }) => {
    x += Math.cos(angle) / length;
    return x;
  });
};

// The first progress at which the test holds, for one that holds from there on.
const firstWhere = (test: (progress: number) => boolean) => {
  let [low, high] = [0, 1];
  for (let step = 0; step < 20; step++) {
    const middle = (low + high) / 2;
    if (test(middle)) high = middle;
    else low = middle;
  }
  return high;
};

export const progressAtEdge = (edge: number, softness: number, isBack: boolean) =>
  firstWhere((progress) => (endsAt(progress, softness, isBack).at(-1) ?? 0) <= edge);

// Where a turn ends, or starts going back. With one page shown there's nothing
// to see once all of it is past the spine, so it's there.
export const fullTurn = (softness: number, isBack: boolean, isWide: boolean) =>
  isWide ? 1 : firstWhere((progress) => Math.max(...endsAt(progress, softness, isBack)) <= 0);

// How dark each strip is at its two ends: more the more it's turned away, and
// the same as the next strip's where they meet. None when the page is flat.
export const shadesAt = (progress: number, angles: readonly number[]) => {
  const curve = Math.sin(Math.PI * Math.min(1, Math.max(0, progress))) ** 0.5;
  const shades = angles.map((angle) => curve * (0.05 + 0.4 * Math.sin(angle) ** 2));
  return shades.map((shade, index) => ({
    start: ((shades[index - 1] ?? shade) + shade) / 2,
    end: ((shades[index + 1] ?? shade) + shade) / 2,
  }));
};

// The way from one progress to another, for a time from 0 to 1. It leaves at
// the speed of the hand (progress for the whole time), and lands without a
// long tail.
export const glide = (start: number, end: number, speed: number) => {
  const distance = end - start;
  const direction = Math.sign(distance);
  const ahead = Math.min(3 * Math.abs(distance), Math.max(0, speed * direction)) * direction;
  const leave = ahead || distance * 0.4;
  const land = distance * 0.5;
  return (t: number) => {
    const [t2, t3] = [t * t, t * t * t];
    return start + (t3 - 2 * t2 + t) * leave + (3 * t2 - 2 * t3) * distance + (t3 - t2) * land;
  };
};
