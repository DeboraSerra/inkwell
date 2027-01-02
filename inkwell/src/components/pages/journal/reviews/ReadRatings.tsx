"use client";

import { Peppers } from "@/components/common/Rating/Peppers";
import { RateDialog } from "@/components/common/Rating/RateDialog";
import { Stars } from "@/components/common/Rating/Stars";
import { ratingWords, spiceWords } from "@/lib/rating-words";
import type { RatedRead } from "@/types/reviews.type";
import { useState } from "react";

const SIZE = "size-3 @xs:size-3.5 @4xl:size-5";

// A read's ratings under its cover, to press to change them: here they're too small to
// choose a star by itself.
export const ReadRatings = ({ read }: Readonly<{ read: RatedRead }>) => {
  const [isRating, setIsRating] = useState(false);
  const { rating, spice } = read;
  return (
    <>
      <button
        type='button'
        onClick={() => setIsRating(true)}
        className='flex min-h-6 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-sm hover:bg-foreground/5 focus-ring'
      >
        <Stars rating={rating} size={SIZE} />
        {spice !== null && <Peppers spice={spice} size={SIZE} />}
        <span className='sr-only'>
          {ratingWords(rating)}
          {spice !== null && `, ${spiceWords(spice)}`}.{" "}
          {rating === null ? "Rate it" : "Change your rating"}
        </span>
      </button>
      {isRating && (
        <RateDialog read={read} onClose={() => setIsRating(false)} />
      )}
    </>
  );
};
