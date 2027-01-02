"use client";

import { createContext, type ReactNode } from "react";

// The year of the notebook whose finished books open their reviews, or null where they open
// their own pages: outside the journal, and in one with the reviews turned off (F39). Read
// with useReviewPath.
export const reviewLinksContext = createContext<number | null>(null);

export const ReviewLinksProvider = ({ year, children }: Readonly<{ year: number | null; children: ReactNode }>) => (
  <reviewLinksContext.Provider value={year}>{children}</reviewLinksContext.Provider>
);
