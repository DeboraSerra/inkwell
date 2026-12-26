// How the Librarian picks (Phase 9g). `chance(count)` gives a whole number from
// 0 up to, not including, count: it's passed in, so the picking stays pure.

// Any of the books but those already picked in this visit, oldest first in
// `picked`. Once they all were, it starts over, without repeating the last one
// unless it's the only book.
export function pickAny(ids: readonly string[], picked: readonly string[], chance: (count: number) => number) {
  const skip = new Set(picked);
  const fresh = ids.filter((id) => !skip.has(id));
  if (fresh.length) return { id: fresh[chance(fresh.length)], startedOver: false };
  const others = ids.filter((id) => id !== picked.at(-1));
  const again = others.length ? others : ids;
  return again.length ? { id: again[chance(again.length)], startedOver: true } : null;
}
