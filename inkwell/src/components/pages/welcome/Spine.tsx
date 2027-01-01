import { cn } from "cn";

const bands = "before:absolute before:border-(--stamp)/60 after:absolute after:border-(--stamp)/60";

// A closed book's back, bound in cloth, with its title stamped on it. The cloth, its stamp
// and the title's size come from around it.
export const Spine = ({ title, isLying = false }: Readonly<{ title: string; isLying?: boolean }>) => (
  <span
    className={cn(
      "relative flex size-full items-center justify-center overflow-hidden font-typed leading-[1.1] font-semibold text-(--stamp)",
      bands,
      isLying
        ? "cloth-lying rounded-[2px] before:inset-y-0 before:left-[4%] before:w-[2%] before:border-x after:inset-y-0 after:right-[4%] after:w-[2%] after:border-x"
        : "cloth-spine rounded-t-[2px] @container-size before:inset-x-0 before:top-[4%] before:h-[2%] before:border-y after:inset-x-0 after:bottom-[4%] after:h-[2%] after:border-y",
    )}
  >
    {/* Turned, not written vertically: Safari cuts vertical text to two lines by writing it across. */}
    <span className={cn("flex shrink-0 items-center justify-center", isLying ? "w-[84%]" : "w-[84cqh] rotate-90")}>
      <span className='line-clamp-2 max-h-[2.1em] text-center text-balance'>{title}</span>
    </span>
  </span>
);
