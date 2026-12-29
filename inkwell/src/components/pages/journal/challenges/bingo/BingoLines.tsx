import { lineDelay } from "@/lib/goal-celebration";
import type { BingoLine } from "@/types/challenges.type";
import { cn } from "cn";

// Drawn by hand, so never quite straight. In hundredths of the card.
const strokeOf = ({ id }: BingoLine) => {
  const [kind, which] = id.split("-");
  const middle = Number(which) * 20 - 10;
  if (kind === "row") return `M3 ${middle + 1.5}C28 ${middle - 2} 66 ${middle + 2.5} 97 ${middle - 1}`;
  if (kind === "column") return `M${middle - 1} 3C${middle + 2} 30 ${middle - 2.5} 64 ${middle + 1} 97`;
  return which === "down" ? "M3 4C32 30 64 69 97 96" : "M3 96C36 69 67 31 97 4";
};

// A pen line across each row, column or diagonal made (11g5), chosen by the user. They
// draw themselves one after another, and are gone once the confetti ends (asked by the user); without
// animations, they stay. The ink darkens what's under it, so the prompts can still be read.
// `playing` are those drawn this time: the others stay hidden, as they were.
export const BingoLines = ({ lines, playing }: Readonly<{ lines: readonly BingoLine[]; playing: readonly BingoLine[] }>) =>
  lines.map((line) => {
    const index = playing.findIndex(({ id }) => id === line.id);
    const animation = line.id.startsWith("column") ? "group-data-[celebration=playing]/card:animate-pen-down" : "group-data-[celebration=playing]/card:animate-pen-across";
    return (
      <svg
        key={line.id}
        aria-hidden
        data-line={line.id}
        viewBox='0 0 100 100'
        preserveAspectRatio='none'
        style={{ animationDelay: `${lineDelay(Math.max(0, index), playing.length)}ms` }}
        className={cn(
          "pointer-events-none absolute inset-0 size-full fill-none stroke-destructive stroke-3 opacity-70 mix-blend-multiply transition-opacity duration-500 [stroke-linecap:round]",
          "motion-safe:group-data-[celebration=waiting]/card:opacity-0 motion-safe:group-data-[celebration=done]/card:opacity-0",
          index < 0 ? "motion-safe:opacity-0" : animation,
        )}
      >
        <path d={strokeOf(line)} vectorEffect='non-scaling-stroke' />
      </svg>
    );
  });
