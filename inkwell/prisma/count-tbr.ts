import "./load-env";
import { prisma } from "@/server/db";
import { dayIn } from "@/server/auth/reader-day.rules";
import { tbrChange, tbrTotals, uncountedBooks } from "@/server/tbr/tbr.rules";
import type { Tx } from "@/types/server.type";

// Counts the books on each reader's TBR when the recording began (Phase 11b3),
// so their months start from the right number, then checks that every row adds
// up to the shelf. Run once, right after the deploy that starts the recording.
// Changes nothing without --apply, and is safe to run again: books already
// counted are left alone.
// Preview: npx tsx prisma/count-tbr.ts
// Count:   npx tsx prisma/count-tbr.ts --apply
const apply = process.argv.includes("--apply");

async function countReader(userId: string, timeZone: string | null, tx: Tx) {
  // Held until the count is saved, so a move meanwhile isn't missed.
  await tx.$queryRaw`SELECT 1 FROM "UserBook" WHERE "userId" = ${userId} ORDER BY "id" FOR UPDATE`;
  const rows = await tx.tbrEvent.findMany({
    where: { userId },
    select: { userBookId: true, date: true, formatsBefore: true, formatsAfter: true },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
  });
  const shelf = await tx.userBook.findMany({
    where: { userId, status: "TO_READ" },
    select: { id: true, status: true, formats: true },
  });
  // Never after a change that was recorded before the count was run.
  const date = rows.at(0)?.date ?? dayIn(timeZone);
  const counted = uncountedBooks(rows, shelf).map(({ userBookId, formats }) => ({
    userId,
    userBookId,
    date,
    formatsBefore: [],
    formatsAfter: formats,
    reason: "COUNTED" as const,
  }));
  if (apply && counted.length) await tx.tbrEvent.createMany({ data: counted });

  const recorded = tbrTotals([...rows, ...counted]);
  const onShelf = tbrTotals(shelf.flatMap((book) => tbrChange(null, book) ?? []));
  return { counted: counted.length, recorded, onShelf, matches: JSON.stringify(recorded) === JSON.stringify(onShelf) };
}

async function main() {
  console.log(`Database: ${new URL(process.env.DATABASE_URL ?? "").hostname}\n`);
  const readers = await prisma.user.findMany({ select: { id: true, timeZone: true }, orderBy: { createdAt: "asc" } });
  let wrong = 0;
  for (const [index, { id, timeZone }] of readers.entries()) {
    const { counted, recorded, onShelf, matches } = await prisma.$transaction((tx) => countReader(id, timeZone, tx), { timeout: 60_000 });
    console.log(`Reader ${index + 1}: ${apply ? "counted" : "would count"} ${counted}, ${onShelf.ALL} on the TBR shelf.`);
    if (matches) continue;
    wrong++;
    console.log(`  The rows don't add up to the shelf. Rows: ${JSON.stringify(recorded)}. Shelf: ${JSON.stringify(onShelf)}.`);
  }
  if (!apply) console.log("\nNothing was changed. Run it again with --apply to count them.");
  if (wrong) process.exitCode = 1;
}

try {
  await main();
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
