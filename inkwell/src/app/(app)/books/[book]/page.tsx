import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BookDetailsPage } from "@/components/pages/books/details";
import { requireUser } from "@/server/auth/auth.guard";
import { listTopics } from "@/server/books/book.service";
import { NotFoundError } from "@/server/errors";
import { getBookDetails } from "@/server/library/library.service";

// A UserBook id. Anything else is not found without asking the database.
const USER_BOOK_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Shared by the title and the page, so the book is read once per request.
// Another reader's book is "not found", as an unknown id is.
const loadBook = cache(async (userBookId: string) => {
  const user = await requireUser();
  if (!USER_BOOK_ID.test(userBookId)) notFound();
  try {
    return await getBookDetails(user.id, userBookId);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }
});

// Typed by hand rather than with Next's global PageProps, which only exists
// once `next build` or `next typegen` has run, so CI's type check (run first) fails.
export async function generateMetadata(props: Readonly<{ params: Promise<{ book: string }> }>): Promise<Metadata> {
  const { book } = await props.params;
  const details = await loadBook(book);
  return {
    title: `${details.title} · Inkwell`,
    description: `${details.title} in your library: its details, editions and read dates.`,
  };
}

// The genre and trope lists are for the edit dialog's fields.
export default async function BookPage(props: Readonly<{ params: Promise<{ book: string }> }>) {
  const { book } = await props.params;
  const [details, topics] = await Promise.all([loadBook(book), listTopics()]);
  return <BookDetailsPage book={details} topics={topics} />;
}
