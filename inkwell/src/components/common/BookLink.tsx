"use client";

import { useIsExample } from "@/hooks/use-is-example";
import { cn } from "cn";
import Link from "next/link";
import type { ReactNode } from "react";

// A link to a book's page, or only what's in it on the public home page's journal (F32e).
export const BookLink = ({ id, className, children }: Readonly<{ id: string; className?: string; children: ReactNode }>) =>
  useIsExample() ? (
    <span className={cn(className, "hover:bg-transparent hover:no-underline")}>{children}</span>
  ) : (
    <Link href={`/books/${id}`} className={className}>
      {children}
    </Link>
  );
