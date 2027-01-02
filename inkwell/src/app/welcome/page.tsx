import { Welcome } from "@/components/pages/welcome";
import { getPublicBooks } from "@/server/books/public-books.service";
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { connection } from "next/server";

// Public (F32): the proxy shows it at "/" to anyone not signed in.
// Its picture for shared links is opengraph-image.jpg, here beside it: the room at 1200x630.
const title = "Inkwell · Your reading journal";
const description = "Keep your TBR, your wishlist and every book you read, in a journal that fills itself as you go.";
export const metadata: Metadata = {
  title,
  description,
  robots: { index: true },
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", siteName: "Inkwell", type: "website" },
  twitter: { card: "summary_large_image" },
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
