import type { BookFormat } from "@/generated/prisma/enums";
// A finished read on the reading list (11k). `started` is null when it isn't known, or
// when it would say the same as `finished`. `rating` goes from 1 to 10, two to a star,
// and is null for one not rated.
export type ListedRead = {
  id: string;
  bookId: string;
  title: string;
  authors: string[];
  formats: BookFormat[];
  started: string | null;
  finished: string;
  rating: number | null;
};
