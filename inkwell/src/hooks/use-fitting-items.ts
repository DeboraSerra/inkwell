import { useLayoutEffect, useRef, useState } from "react";

// How many of a wrapping list's `count` items show, for a list cut to a few lines by its
// height, which has to be `relative`. All of them until it's measured.
export function useFittingItems<List extends HTMLElement>(count: number) {
  const list = useRef<List>(null);
  const [fitting, setFitting] = useState(count);
  useLayoutEffect(() => {
    const element = list.current;
    if (!element) return;
    const measure = () => {
      const cut = Array.from(element.children).findIndex((item) => (item as HTMLElement).offsetTop >= element.clientHeight);
      // Nothing has a height while it isn't shown.
      setFitting(cut === -1 || element.clientHeight === 0 ? count : cut);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [count]);
  return { list, fitting };
}
