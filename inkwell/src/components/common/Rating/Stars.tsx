import { cn } from "cn";
import { Star } from "lucide-react";

const PLACES = [1, 2, 3, 4, 5];

const Row = ({
  className,
  size,
}: Readonly<{ className: string; size: string }>) => (
  <span className={className}>
    {PLACES.map((place) => (
      <Star
        key={place}
        strokeWidth={1.25}
        className={cn("shrink-0 stroke-(--star-edge) px-px", size)}
      />
    ))}
  </span>
);

// A rating from 1 to 10 as five stars, with halves, or none filled in without one. Only
// seen: what shows it says it in words (lib/rating-words.ts). `size` is each star's.
export const Stars = ({
  rating,
  size,
}: Readonly<{ rating: number | null; size: string }>) => (
  <span
    aria-hidden
    data-rating={rating ?? undefined}
    className='relative inline-flex shrink-0'
  >
    <Row size={size} className='flex fill-foreground/10 [&_svg]:fill-inherit' />
    <span
      className='absolute inset-y-0 left-0 overflow-hidden'
      style={{ width: `${(rating ?? 0) * 10}%` }}
    >
      <Row
        size={size}
        className='flex w-max fill-(--star) [&_svg]:fill-inherit'
      />
    </span>
  </span>
);
