// The books as they're already shown, updated: one that left is taken out, and a
// new one goes after the book it follows in `books`, or first.
export function keepOrder<T extends { id: string }>(shown: readonly T[], books: readonly T[]): T[] {
  const latest = new Map(books.map((book) => [book.id, book]));
  const kept = shown.flatMap(({ id }) => latest.get(id) ?? []);
  const known = new Set(kept.map(({ id }) => id));
  for (const [index, book] of books.entries()) {
    if (known.has(book.id)) continue;
    const before = books.at(index - 1);
    const place = index === 0 ? 0 : kept.findIndex(({ id }) => id === before?.id) + 1;
    kept.splice(place, 0, book);
  }
  return kept;
}
