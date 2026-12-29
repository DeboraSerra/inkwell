import { Star } from "lucide-react";

const PLACES = [1, 2, 3, 4, 5];

const Row = ({ className }: Readonly<{ className: string }>) => (
  <span className={className}>
    {PLACES.map((place) => (
      <Star key={place} className='size-3 shrink-0 fill-current px-px @xs:size-3.5 @4xl:size-4' />
    ))}
  </span>
);

// A rating from 1 to 10 as five stars, with halves. They're made up until 11.2h, so
// they aren't read out.
export const Stars = ({ rating }: Readonly<{ rating: number }>) => (
  <span aria-hidden data-rating={rating} className='relative inline-flex shrink-0'>
    <Row className='flex text-foreground/20' />
    <span className='absolute inset-y-0 left-0 overflow-hidden' style={{ width: `${rating * 10}%` }}>
      <Row className='flex w-max text-(--star)' />
    </span>
  </span>
);
