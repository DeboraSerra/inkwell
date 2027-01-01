import { type RefObject, useEffect, useState } from "react";

// How much of a book has to be in the window for it to be opened.
const ENOUGH = 0.35;

// Which of a list's items are past the window's sides, as the room can be wider than it. The
// keyboard mustn't stop at what can't be seen.
export function useCutOff(list: RefObject<HTMLElement | null>): ReadonlySet<number> {
  const [cutOff, setCutOff] = useState<ReadonlySet<number>>(new Set());
  useEffect(() => {
    const look = () => {
      const past = [...(list.current?.children ?? [])].flatMap((item, index) => {
        const { left, right, width } = item.getBoundingClientRect();
        const inWindow = Math.min(right, globalThis.innerWidth) - Math.max(left, 0);
        return width > 0 && inWindow < width * ENOUGH ? [index] : [];
      });
      setCutOff((before) => (before.size === past.length && past.every((index) => before.has(index)) ? before : new Set(past)));
    };
    look();
    globalThis.addEventListener("resize", look);
    return () => globalThis.removeEventListener("resize", look);
  }, [list]);
  return cutOff;
}
