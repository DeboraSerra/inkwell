import type { YearSpine } from "@/types/stats.type";
import { cn } from "cn";

const Sample = ({ spine }: Readonly<{ spine?: YearSpine }>) => (
  <span aria-hidden className='h-4 w-2.5 shrink-0 rounded-xs border border-current' style={spine && { backgroundColor: spine.color, borderColor: spine.color }} />
);

const ITEM = "flex h-7 items-center gap-1.5 rounded-sm px-1 text-lg";

// The years on the shelves, which also turns them on and off. The notebook's own is always
// on. Pointing at one, or reaching it with the keyboard, shows its books alone.
export const YearKey = ({
  own,
  years,
  spines,
  onToggle,
  onLight,
}: Readonly<{
  own: number;
  years: number[];
  spines: YearSpine[];
  onToggle: (year: number) => void;
  onLight: (year: number | null) => void;
}>) => (
  <ul aria-label='Years on the shelves' className='flex flex-wrap justify-center gap-x-2'>
    {years.map((year) => {
      const spine = spines.find((one) => one.year === year);
      const content = (
        <>
          <Sample spine={spine} />
          {year}
        </>
      );
      return (
        <li
          key={year}
          // A touch would leave it lit.
          onPointerEnter={({ pointerType }) => pointerType === "mouse" && onLight(year)}
          onPointerLeave={() => onLight(null)}
        >
          {year === own ? (
            <span className={cn(ITEM, "font-bold")}>{content}</span>
          ) : (
            <button
              type='button'
              aria-pressed={!!spine}
              onClick={() => onToggle(year)}
              onFocus={({ currentTarget }) => currentTarget.matches(":focus-visible") && onLight(year)}
              onBlur={() => onLight(null)}
              className={cn(ITEM, "cursor-pointer focus-ring", !spine && "text-muted-foreground")}
            >
              {content}
            </button>
          )}
        </li>
      );
    })}
  </ul>
);
