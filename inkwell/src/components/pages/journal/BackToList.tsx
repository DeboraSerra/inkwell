"use client";

import { Button } from "@/components/ui/button";
import { useIsExample } from "@/hooks/use-is-example";
import { usePageState } from "@/hooks/use-page-state";
import { journalPath } from "@/lib/journal-pages";
import { ChevronLeft } from "lucide-react";
import { cn } from "cn";
import Link from "next/link";

// From one of a section's pages straight back to the page that lists them, however many
// pages away, in the page's bottom left corner (asked by the user). That's the section's
// first, or for the reviews a card of the reading list, whose `number` is given.
export const BackToList = ({
  year,
  slug,
  number,
  children,
}: Readonly<{ year: number; slug: string; number?: number; children: string }>) => {
  const page = usePageState();
  // An example has no list to go back to.
  if (useIsExample()) return null;
  return (
    <Button
      variant='link'
      size='sm'
      nativeButton={false}
      render={<Link href={journalPath(year, slug, number)} scroll={false} />}
      className={cn(
        "absolute bottom-0 left-1 h-6 px-1.5 font-hand text-base font-normal @4xl:bottom-1 @4xl:left-2 @4xl:text-lg",
        // Over the corner that turns the page (z-20), but not over a page turning (z-10).
        page !== "turning" && "z-30",
      )}
    >
      <ChevronLeft aria-hidden />
      {children}
    </Button>
  );
};
