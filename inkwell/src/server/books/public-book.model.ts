import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import type { Db } from "@/types/server.type";

// Only the shared catalog, never a private document. With a synopsis, a real cover (Amazon's
// own icons, which documents get, are under /images/G/), an author and a genre, so there's
// something to show, and nothing erotic, since anyone can see it.
const PUBLIC: Prisma.BookWhereInput = {
  ownerId: null,
  description: { not: null },
  coverUrl: { startsWith: "https://" },
  authors: { isEmpty: false },
  genres: { some: {}, none: { genre: { name: "Erotica" } } },
  NOT: [
    { description: "" },
    { coverUrl: { contains: "/images/G/" } },
    ...["erotic", "erótic", "smut", "bdsm"].flatMap((word): Prisma.BookWhereInput[] => [
      { title: { contains: word, mode: "insensitive" } },
      { tagSearch: { contains: word } },
    ]),
  ],
};

export function listPublicBookTitles(db: Db = prisma) {
  return db.book.findMany({ where: PUBLIC, select: { id: true, title: true } });
}

// Still public ones only, whatever ids are asked for.
export function findPublicBooks(ids: readonly string[], db: Db = prisma) {
  return db.book.findMany({
    where: { AND: [PUBLIC, { id: { in: [...ids] } }] },
    select: {
      id: true,
      title: true,
      authors: true,
      coverUrl: true,
      pageCount: true,
      publishedYear: true,
      lengthCategory: true,
      tags: true,
      description: true,
      genres: { select: { source: true, createdAt: true, genre: { select: { name: true } } } },
      tropes: { select: { source: true, createdAt: true, trope: { select: { name: true } } } },
    },
  });
}
