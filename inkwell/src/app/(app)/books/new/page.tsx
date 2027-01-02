import type { Metadata } from "next";
import { BooksNew } from "@/components/pages/books/new";
import { requireUser } from "@/server/auth/auth.guard";

// Each page has its own title, so tabs and screen readers can tell them apart.
export const metadata: Metadata = {
  title: "Add a book · Inkwell",
  description: "Add a book by its ISBN, its barcode or its title, or write it in yourself.",
};

// The add actions run here, and their after() work (synopsis lookups, then
// an AI call with retries) is bound by this route's limit. Under the
// platform default it can be cut off before the enrichment runs.
export const maxDuration = 120;

export default async function AddBookPage() {
  await requireUser();

  return <BooksNew />;
}
