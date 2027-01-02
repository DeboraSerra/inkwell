import { Welcome } from "@/components/pages/welcome";
import { getPublicBooks } from "@/server/books/public-books.service";
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";

// Public (F32): the proxy shows it at "/" to anyone not signed in.
export const metadata: Metadata = {
  title: "Inkwell · Your reading journal",
  robots: { index: true },
  alternates: { canonical: "/" },
};

// Each visit gets one of these picks at random, and each is made at most once an hour. So
// however many visits there are, they cost the database next to nothing.
const PICKS = 40;
const pickedBooks = unstable_cache((_pick: number) => getPublicBooks(), ["opened-books"], { revalidate: 3600 });

export default async function WelcomePage() {
  // Drawn anew for each visit, not once in the build.
  await connection();
  return <Welcome books={await pickedBooks(Math.floor(Math.random() * PICKS))} />;
}
