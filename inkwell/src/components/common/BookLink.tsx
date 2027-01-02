"use client";

import { useIsExample } from "@/hooks/use-is-example";
import { useReviewPath } from "@/hooks/use-review-path";
import { cn } from "cn";
import Link from "next/link";
import type { ReactNode } from "react";

// A link to a book's page, or only what's in it on the public home page's journal (F32e).
// In the journal, a finished read (`readId`) opens its review (asked by the user).
export const BookLink = ({ id, readId, className, children }: Readonly<{ id: string; readId?: string; className?: string; children: ReactNode }>) => {
  const review = useReviewPath(readId);
  return useIsExample() ? (
    <span className={cn(className, "hover:bg-transparent hover:no-underline")}>{children}</span>
  ) : (
    <Link href={review ?? `/books/${id}`} {...(review && { prefetch: false, scroll: false })} className={className}>
      {children}
    </Link>
  );
};
