import { reviewLinksContext } from "@/components/contexts/ReviewLinksContext";
import { reviewPath } from "@/lib/journal-pages";
import { useContext } from "react";

// Where a finished read's review is, or undefined when it has none to open here. One
// finished in another year is sent on to that year's notebook.
export function useReviewPath(readId?: string) {
  const year = useContext(reviewLinksContext);
  return year !== null && readId ? reviewPath(year, readId) : undefined;
}
