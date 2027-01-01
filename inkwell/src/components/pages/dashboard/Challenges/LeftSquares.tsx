import { useFittingItems } from "@/hooks/use-fitting-items";
import type { OpenChallenge } from "@/types/challenges.type";
import { cn } from "cn";
import { LeftSquare } from "./LeftSquare";

// A challenge's empty squares on one line, or two on a phone (asked by the user), and how
// many more there are: after them, or over them on a phone, which leaves them the width.
export const LeftSquares = ({
  year,
  challenge,
}: Readonly<{ year: number; challenge: OpenChallenge }>) => {
  const { name, left } = challenge;
  const { list, fitting } = useFittingItems<HTMLUListElement>(left.length);
  return (
    <div className='grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5 text-xs'>
      <h3 className='text-sm text-muted-foreground @xl:col-span-2'>
        Still to fill
      </h3>
      <ul
        ref={list}
        aria-label={`Still to fill in ${name}`}
        className='relative col-span-2 row-start-2 flex h-13.5 flex-wrap content-start gap-1.5 overflow-hidden @xl:col-span-1 @xl:h-6'
      >
        {left.map((square, index) => (
          // The rest are on lines that don't show, so they can't take the focus either.
          <li
            key={square.place}
            className={cn("flex max-w-full", index >= fitting && "invisible")}
          >
            <LeftSquare year={year} challenge={challenge} square={square} />
          </li>
        ))}
      </ul>
      {left.length > fitting && (
        <p className='col-start-2 row-start-1 text-muted-foreground @xl:row-start-2'>
          and {left.length - fitting} more
        </p>
      )}
    </div>
  );
};
