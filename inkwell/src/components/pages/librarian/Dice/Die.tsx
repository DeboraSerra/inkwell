import type { DieFace, DieSides } from "@/types/librarian.type";
import { cn } from "cn";

// Each die's outline and the face turned to the reader, on a 100 by 100 grid,
// with how far down its number goes. All light colors from the palette, so the
// dark number reads on them in both themes.
const SHAPES: Record<DieSides, { outline: string; face: string; y: number; color: string }> = {
  4: { outline: "50,10 93,86 7,86", face: "50,30 77,78 23,78", y: 62, color: "fill-anzac-300 stroke-anzac-300" },
  6: { outline: "12,12 88,12 88,88 12,88", face: "20,20 80,20 80,80 20,80", y: 51, color: "fill-big-stone-200 stroke-big-stone-200" },
  8: { outline: "50,6 92,50 50,94 8,50", face: "50,16 75,61 25,61", y: 47, color: "fill-merino-300 stroke-merino-300" },
  10: { outline: "50,6 94,42 94,56 50,94 6,56 6,42", face: "50,14 77,52 50,72 23,52", y: 44, color: "fill-big-stone-100 stroke-big-stone-100" },
  12: {
    outline: "50,6 77,14 94,37 94,63 77,86 50,94 23,86 6,63 6,37 23,14",
    face: "50,20 80,42 69,77 31,77 20,42",
    y: 51,
    color: "fill-anzac-200 stroke-anzac-200",
  },
  20: { outline: "50,6 90,28 90,72 50,94 10,72 10,28", face: "50,18 80,73 20,73", y: 56, color: "fill-big-stone-300 stroke-big-stone-300" },
};

// A die showing how many sides it has until it's rolled, then what it landed on. Hidden from screen readers, which get text.
export function Die({
  sides,
  value,
  isRolling = false,
  className,
}: Readonly<DieFace & { sides: DieSides; className?: string }>) {
  const { outline, face, y, color } = SHAPES[sides];
  return (
    <svg
      viewBox='0 0 100 100'
      aria-hidden
      className={cn("shrink-0 overflow-visible", isRolling && "animate-die-roll", className)}
    >
      <polygon points={outline} strokeWidth={10} strokeLinejoin='round' className={color} />
      <polygon points={face} strokeWidth={6} strokeLinejoin='round' className='fill-white/45 stroke-white/45' />
      <text
        x={50}
        y={y}
        textAnchor='middle'
        dominantBaseline='central'
        className='fill-big-stone-950 text-[32px] font-bold'
      >
        {isRolling ? "?" : (value ?? sides)}
      </text>
    </svg>
  );
}
