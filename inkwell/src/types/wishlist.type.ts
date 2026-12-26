// One book on a public wishlist (8.2f): only what the page shows.
export type PublicWishlistBook = {
  id: string;
  title: string;
  authors: string[];
  coverUrl: string | null;
  // One the reader wants most (8.3c), shown in a list of its own.
  hearted: boolean;
};

// A public wishlist: whose it is (a name, or an email without its provider),
// and its books.
export type PublicWishlist = { owner: string; books: PublicWishlistBook[] };

// What turning the public link on or off reports back.
export type WishlistShareResult = { token: string | null; error?: undefined } | { token?: undefined; error: string };
