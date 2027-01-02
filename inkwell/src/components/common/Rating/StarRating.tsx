import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ratingWords } from "@/lib/rating-words";
import { RATING_MAX } from "@/server/reviews/review.rules";
import { type Ref, useState } from "react";
import { Stars } from "./Stars";

const RATINGS = Array.from({ length: RATING_MAX }, (_, index) => index + 1);

// Five stars to choose a rating from, each in two halves, by mouse, touch or arrow keys.
export const StarRating = ({
  ref,
  value,
  onChange,
  labelledBy,
}: Readonly<{
  ref?: Ref<HTMLDivElement>;
  value: number | null;
  onChange: (rating: number) => void;
  labelledBy: string;
}>) => {
  // The stars under the mouse, before choosing them.
  const [pointed, setPointed] = useState<number | null>(null);
  return (
    <RadioGroup
      ref={ref}
      aria-labelledby={labelledBy}
      value={value}
      onValueChange={(next) => onChange(next as number)}
      onPointerLeave={() => setPointed(null)}
      className='relative flex w-max gap-0 rounded-lg has-focus-visible:ring-2 has-focus-visible:ring-ring'
    >
      <Stars rating={pointed ?? value} size='size-12' />
      {RATINGS.map((rating) => (
        <RadioGroupItem
          key={rating}
          value={rating}
          aria-label={ratingWords(rating)}
          onPointerEnter={(event) =>
            event.pointerType === "mouse" && setPointed(rating)
          }
          className='absolute inset-y-0 aspect-auto h-full w-[10%] cursor-pointer rounded-none opacity-0 after:hidden'
          style={{ left: `${(rating - 1) * 10}%` }}
        />
      ))}
    </RadioGroup>
  );
};
