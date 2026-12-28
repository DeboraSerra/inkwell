// Some of them, picked by chance, each at most once. `random` gives a
// whole number under the one it gets.
export function pickSome<T>(items: readonly T[], count: number, random: (below: number) => number): T[] {
  const left = [...items];
  return Array.from({ length: Math.min(count, left.length) }, () => left.splice(random(left.length), 1)[0]);
}
