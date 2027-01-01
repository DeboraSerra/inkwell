import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The browser tests (e2e/) build into their own folder, so their build, wired
  // to the Auth emulator, never replaces the real one in .next.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    // Covers from the book APIs are fetched by the app's server rather than the
    // reader's browser (see components/common/BookCover.tsx). Older Open Library
    // covers redirect to the Internet Archive, which some browsers block; the
    // optimizer follows up to 3 redirects. Keep this list in sync with
    // isOptimized there.
    remotePatterns: [
      { protocol: "https", hostname: "covers.openlibrary.org", pathname: "/b/**", search: "" },
      // Google's cover links carry the volume id in the query string.
      { protocol: "https", hostname: "books.google.com", pathname: "/books/content" },
      { protocol: "https", hostname: "books.google.com", pathname: "/books/publisher/content" },
      // Only for the journal's images (lib/page-image.ts), which can't be drawn with
      // another site's covers. Elsewhere the reader's browser fetches these.
      { protocol: "https", hostname: "m.media-amazon.com", pathname: "/images/I/**", search: "" },
    ],
  },
  allowedDevOrigins: ['192.168.1.*']
};

export default nextConfig;
