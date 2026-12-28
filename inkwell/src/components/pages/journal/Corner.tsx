import { cn } from "cn";
import type { ComponentProps } from "react";

// The bottom corner of a page, to click or pull. The links under the notebook do
// the same, so it's only for pointers. Bigger than the fold it shows, for a
// finger; the hard cover doesn't fold, nor does the side a page is bound on. With
// a mouse the fold only shows on hover.
export const Corner = ({
  side,
  hasFold,
  className,
  ...handlers
}: Readonly<{ side: "previous" | "next"; hasFold: boolean } & Pick<ComponentProps<"button">, "onPointerDown" | "onClick" | "className">>) => {
  const isNext = side === "next";
  return (
    <button
      type='button'
      tabIndex={-1}
      aria-hidden
      data-corner={side}
      {...handlers}
      className={cn(
        "group absolute bottom-0 z-20 flex size-14 cursor-grab touch-none items-end outline-none active:cursor-grabbing",
        isNext ? "right-0 justify-end" : "left-0",
        className,
      )}
    >
      {hasFold && (
        <span
          className={cn(
            "size-6 [@media(hover:hover)]:size-0 from-merino-400 from-35% via-merino-200 via-45% to-transparent to-50% transition-[width,height] group-hover:size-8 motion-reduce:transition-none",
            // On one page, the left side is the spine.
            isNext ? "rounded-br-sm bg-linear-to-tl" : "hidden rounded-bl-sm bg-linear-to-tr @4xl:block",
          )}
        />
      )}
    </button>
  );
};
