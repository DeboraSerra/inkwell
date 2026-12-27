// The Wishlist shows its hearted books first, whatever the sort (8.3c). For
// the orders the database can't run: each group keeps the order given.
export const heartedFirst = <T extends { hearted: boolean }>(books: readonly T[]) => [
  ...books.filter(({ hearted }) => hearted),
  ...books.filter(({ hearted }) => !hearted),
];
