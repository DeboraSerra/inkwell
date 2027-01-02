import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicWishlist } from "@/components/pages/wishlist/PublicWishlist";
import { NotFoundError, RateLimitError } from "@/server/errors";
import { getPublicWishlist } from "@/server/wishlist/wishlist.service";

// Public (8.2f): anyone with the link sees the wishlist and whose it is, with
// no sign-in.
// Kept out of search engines, and no referrer is sent, so the link's token
// never reaches a cover host.
export const metadata: Metadata = {
  title: "Wishlist · Inkwell",
  description: "A reader's wishlist: the books they'd love to have.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

// Typed by hand rather than with Next's global PageProps (see books/[book]).
export default async function WishlistPage(props: Readonly<{ params: Promise<{ token: string }> }>) {
  const { token } = await props.params;
  try {
    const { owner, books } = await getPublicWishlist(token);
    return <PublicWishlist owner={owner} books={books} />;
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    if (error instanceof RateLimitError) return <PublicWishlist owner={null} books={null} />;
    throw error;
  }
}
