import "./load-env";
import { fillMissingPublishers } from "@/server/books/publisher.service";
import { prisma } from "@/server/db";

// Finds the publishers of the finished books that have none (F27), which the daily job does
// 40 at a time. Free: it only asks Open Library and Google Books. Safe to run again, and to
// stop. A book with no publisher found is left alone for 30 days.
// Run with: npx tsx --conditions=react-server prisma/backfill-publishers.ts
console.log(`Looking on ${new URL(process.env.DATABASE_URL ?? "").hostname}.`);
const total = { checked: 0, found: 0 };
for (;;) {
  const { checked, found } = await fillMissingPublishers();
  if (checked === 0) break;
  total.checked += checked;
  total.found += found;
  console.log(`${total.found} publishers found of ${total.checked} books.`);
}
await prisma.$disconnect();
