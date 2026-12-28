"use client";

import { cn } from "@/lib/utils";
import Image from "next/image";
import { type SyntheticEvent, useCallback, useState } from "react";

// Covers that go through Next's image optimizer, so the app's server
// fetches them and the reader's browser never does. Older Open Library covers
// redirect to the Internet Archive, which some browsers block or which can be
// slow; the server follows those redirects instead. Must match `remotePatterns`
// in next.config.ts, path included: next/image throws for any other address.
const GOOGLE_COVER_PATHS = new Set([
  "/books/content",
  "/books/publisher/content",
]);
const isOptimized = ({ hostname, pathname, search }: URL) =>
  (hostname === "covers.openlibrary.org" &&
    pathname.startsWith("/b/") &&
    !search) ||
  (hostname === "books.google.com" && GOOGLE_COVER_PATHS.has(pathname));

// Only https covers are shown, as the server only saves those. A URL being
// typed into the cover field (anything, even `javascript:`) shows the
// placeholder until it's one.
const httpsUrl = (src: string) => {
  try {
    const url = new URL(src);
    return url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
};

// Amazon keeps its own icons, such as the one every document gets, under
// /images/G/, and real covers under /images/I/.
const isAmazonIcon = ({ hostname, pathname }: URL) =>
  /(?:^|\.)(?:media-amazon|ssl-images-amazon)\.com$/.test(hostname) &&
  pathname.startsWith("/images/G/");

// A book's cover, or the placeholder when there's no real one: none, one of
// Amazon's icons, an empty image or one that fails to load.
// `width` and `height` are the displayed size in CSS pixels; `className` sets
// the box. Covers from other hosts (Amazon, any https URL typed by hand) stay
// a plain <img>, since the optimizer only fetches allowed addresses. No referrer
// is sent to those, because some cover hosts refuse requests that carry one.
// `title` is written on the placeholder, for a place that doesn't show it elsewhere.
// `isTitleLarge` gives it all of a small cover, below what's in its top corner.
export function BookCover({
  src,
  className,
  width,
  height,
  lazy = false,
  title,
  isTitleLarge = false,
}: Readonly<{
  src?: string | null;
  className?: string;
  width: number;
  height: number;
  lazy?: boolean;
  title?: string;
  isTitleLarge?: boolean;
}>) {
  // The URL that failed, so a different cover gets its own chance.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  // A server-rendered image can fail before React attaches onError, and that
  // error event is never seen. A finished image with no width failed, so
  // check once when the element mounts.
  const checkLoaded = useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete && img.naturalWidth === 0 && src) setFailedSrc(src);
    },
    [src],
  );

  // Some hosts answer with a single pixel when they have no cover.
  const checkSize = (event: SyntheticEvent<HTMLImageElement>) => {
    if (src && event.currentTarget.naturalWidth <= 1) setFailedSrc(src);
  };

  const classes = cn("shrink-0 rounded-sm object-cover", className);
  const loading = lazy ? "lazy" : undefined;

  const url = src ? httpsUrl(src) : null;
  if (!src || !url || failedSrc === src || isAmazonIcon(url)) {
    if (title) {
      return (
        <span
          className={cn(
            "@container relative block shrink-0 overflow-hidden rounded-sm",
            className,
          )}
        >
          <Image
            src='/assets/cover-placeholder.jpg'
            alt=''
            loading={loading}
            className='size-full object-cover'
            width={width}
            height={height}
          />
          {/* Inside the frame, above the bottom ornament. Hidden: the caller names the book. */}
          <span
            aria-hidden
            className={cn(
              "absolute w-full h-full x-0 top-0 bottom-0 flex items-center justify-center bg-radial from-transparent to-99% to-primary/60",
            )}
          >
            <span
              className={cn(
                "text-center font-semibold wrap-anywhere hyphens-auto",
                isTitleLarge
                  ? "line-clamp-4 font-sans text-white text-[max(0.5625rem,16.5cqw)] leading-[1.1] tracking-tight"
                  : "line-clamp-5 text-amber-50 text-shadow-secondary text-shadow-md text-[max(0.5rem,12.5cqw)] @max-[4rem]:line-clamp-3 leading-tight",
              )}
            >
              {title}
            </span>
          </span>
        </span>
      );
    }
    return (
      <Image
        src='/assets/cover-placeholder.jpg'
        alt=''
        loading={loading}
        className={classes}
        width={width}
        height={height}
      />
    );
  }
  if (isOptimized(url)) {
    return (
      <Image
        ref={checkLoaded}
        src={src}
        alt=''
        loading={loading}
        onError={() => setFailedSrc(src)}
        onLoad={checkSize}
        className={classes}
        width={width}
        height={height}
      />
    );
  }
  return (
    // biome-ignore lint/performance/noImgElement: covers outside next.config's remotePatterns can't go through the optimizer, and need no-referrer
    <img
      ref={checkLoaded}
      src={url.href}
      alt=''
      loading={loading}
      referrerPolicy='no-referrer'
      onError={() => setFailedSrc(src)}
      onLoad={checkSize}
      className={classes}
      width={width}
      height={height}
    />
  );
}
