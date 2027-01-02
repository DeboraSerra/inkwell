import { SPICE_MAX } from "@/server/reviews/review.rules";
import { cn } from "cn";

const PLACES = Array.from({ length: SPICE_MAX }, (_, index) => index + 1);

// How spicy a book is, as chili peppers, drawn as on the user's paper journal. Only seen, as
// the stars are. `size` is each pepper's.
export const Peppers = ({
  spice,
  size,
}: Readonly<{ spice: number; size: string }>) => (
  <span aria-hidden data-spice={spice} className='inline-flex shrink-0'>
    {PLACES.map((place) => (
      <svg
        key={place}
        aria-hidden
        viewBox='0 0 24 24'
        className={cn(
          "shrink-0 stroke-(--spice-edge)",
          size,
          place <= spice ? "fill-(--spice)" : "fill-foreground/10",
        )}
      >
        <path
          strokeWidth='1.25'
          strokeLinejoin='round'
          d='M14.6 7.2c3.6-.9 5.6 1.6 4.7 5.4-1.3 5.4-7 9.2-14.6 8.6-.9-.1-.9-1.1-.1-1.3 4.4-1.2 6.2-3.9 6.8-7.6.4-2.7 1.2-4.6 3.2-5.1Z'
        />
        <path
          fill='none'
          strokeWidth='2'
          strokeLinecap='round'
          d='M16 6.2c-.1-1.8.6-3.1 2.2-3.8'
        />
      </svg>
    ))}
  </span>
);
