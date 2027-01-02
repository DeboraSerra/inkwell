"use client";

import { RateDialog } from "@/components/common/Rating/RateDialog";
import { BookFormat } from "@/generated/prisma/enums";
import { FORMAT_LABELS } from "@/lib/formats";
import type { RatedRead } from "@/types/reviews.type";
import { cn } from "cn";
import { useState } from "react";

// An icon for each format, to press to change them (11.2b2). Those the book was read in come
// first, and the others are faded (asked by the user), as all are when it isn't known.
export const ReadFormats = ({
  read,
  className,
}: Readonly<{ read: RatedRead; className?: string }>) => {
  const [isChoosing, setIsChoosing] = useState(false);
  const { formats } = read;
  const others = Object.values(BookFormat).filter(
    (format) => !formats.includes(format),
  );
  return (
    <>
      <button
        type='button'
        onClick={() => setIsChoosing(true)}
        className={cn(
          "-mx-1 flex min-h-6 cursor-pointer items-center gap-2 rounded-sm px-1 hover:bg-foreground/5 focus-ring @4xl:gap-2",
          className,
        )}
      >
        {[...formats, ...others].map((format) => (
          <span
            key={format}
            aria-hidden
            className={cn(
              "flex items-center gap-1.5 [&_svg]:size-4 @4xl:[&_svg]:size-4.5",
              !formats.includes(format) && "text-muted-foreground/65",
            )}
          >
            {FORMAT_LABELS[format].label}
          </span>
        ))}
        <span className='sr-only'>
          {formats.length > 0
            ? `${formats.map((format) => FORMAT_LABELS[format].title).join(", ")}. Change the format read`
            : "Not known. Choose the format read"}
        </span>
      </button>
      {isChoosing && (
        <RateDialog read={read} onClose={() => setIsChoosing(false)} />
      )}
    </>
  );
};
