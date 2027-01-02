// The reading list (Phase 11k), on library cards. Pure functions with no I/O, shared with
// the page.

export const READS_PER_CARD = 8;

// A year with nothing finished still has a card, to say so.
export const readingListPageCount = (finished: number) => Math.max(1, Math.ceil(finished / READS_PER_CARD));

// Which of the year's books a card has, from its first to its last (F30).
export const cardBooks = (card: number, total: number) => ({
  first: Math.min(total, (card - 1) * READS_PER_CARD + 1),
  last: Math.min(total, card * READS_PER_CARD),
});

// The card with one of the year's books, from its place among them. The reviews are in the
// same order, so it's also the card with a review's read (11.2h).
export const cardOf = (place: number) => Math.ceil(place / READS_PER_CARD);
