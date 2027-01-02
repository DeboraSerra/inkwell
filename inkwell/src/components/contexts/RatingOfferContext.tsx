"use client";

import { RateDialog } from "@/components/common/Rating/RateDialog";
import { knownFormats } from "@/server/reviews/formats-read.rules";
import type { FinishedRead } from "@/types/reviews.type";
import { createContext, type ReactNode, useState } from "react";

// Offers to rate a read that was just finished (11.2b). Read with useOfferRating
// (hooks/use-offer-rating.ts). Outside the app's layout nothing is offered.
export const ratingOfferContext = createContext<(read: FinishedRead) => void>(
  () => undefined,
);

// In the app's layout, since a book finished leaves the shelf or the dashboard with what
// finished it.
export const RatingOfferContext = ({
  children,
}: Readonly<{ children: ReactNode }>) => {
  const [finished, setFinished] = useState<FinishedRead | null>(null);
  return (
    <ratingOfferContext.Provider value={setFinished}>
      {children}
      {finished && (
        <RateDialog
          key={finished.id}
          isOffered
          read={{ id: finished.id, title: finished.title, rating: null, spice: null, formats: knownFormats(null, finished.owned) }}
          onClose={() => setFinished(null)}
        />
      )}
    </ratingOfferContext.Provider>
  );
};
