import "./load-env";
import { createMessage } from "@/config/anthropic";
import { prisma } from "@/server/db";
import { BOOKS_PER_REQUEST, languageRequest, parseLanguageReply } from "@/server/enrichment/language-guess.rules";

// Asks Claude for the language of the shared books that have none, from their title and
// subtitle (F9). Never a reader's own documents, and never over a language already there.
// Safe to run again: it only asks about what's left. It makes paid API calls, one per 40
// books, unless --dry-run.
// Run with: npx tsx --conditions=react-server prisma/backfill-languages.ts [--dry-run]
const dryRun = process.argv.includes("--dry-run");

const books = await prisma.book.findMany({
  where: { ownerId: null, language: null },
  select: { id: true, title: true, subtitle: true },
  orderBy: { createdAt: "asc" },
});
const requests = Math.ceil(books.length / BOOKS_PER_REQUEST);
console.log(`${books.length} shared books with no language, ${requests} requests, on ${new URL(process.env.DATABASE_URL ?? "").hostname}.`);

const found: Record<string, number> = {};
let failed = 0;
for (let start = 0; !dryRun && start < books.length; start += BOOKS_PER_REQUEST) {
  const sent = books.slice(start, start + BOOKS_PER_REQUEST);
  const languages = parseLanguageReply(await createMessage(languageRequest(sent)), sent.length);
  if (!languages) {
    failed++;
    continue;
  }
  const byLanguage = new Map<string, string[]>();
  for (const [index, language] of languages) byLanguage.set(language, [...(byLanguage.get(language) ?? []), sent[index].id]);
  for (const [language, ids] of byLanguage) {
    const { count } = await prisma.book.updateMany({ where: { id: { in: ids }, ownerId: null, language: null }, data: { language } });
    found[language] = (found[language] ?? 0) + count;
  }
}
if (!dryRun) console.log("Languages set:", found, failed > 0 ? `${failed} requests had no usable answer; run it again.` : "");
await prisma.$disconnect();
