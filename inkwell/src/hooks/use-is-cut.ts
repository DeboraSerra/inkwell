import { type RefObject, useEffect, useState } from "react";

// Whether an element has more than it shows, sideways: text in columns goes on there.
export function useIsCut(ref: RefObject<HTMLElement | null>) {
  const [isCut, setIsCut] = useState(false);
  // After every render, as its text may have changed without its size changing.
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () => setIsCut(element.scrollWidth > element.clientWidth + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  });
  return isCut;
}
