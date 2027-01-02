import { type CSSProperties, useMemo, useSyncExternalStore } from "react";

const subscribe = (changed: () => void) => {
  const viewport = globalThis.visualViewport;
  viewport?.addEventListener("resize", changed);
  viewport?.addEventListener("scroll", changed);
  return () => {
    viewport?.removeEventListener("resize", changed);
    viewport?.removeEventListener("scroll", changed);
  };
};

// Zoomed in, it's only a part of the screen, which the reader chose.
const read = () => {
  const viewport = globalThis.visualViewport;
  if (!viewport || viewport.scale > 1.01) return "";
  return `${Math.round(viewport.offsetTop)} ${Math.round(viewport.height)}`;
};

// The part of the screen a phone's keyboard leaves, which CSS can't tell, as
// --visible-top and --visible-height.
export function useVisibleArea(): CSSProperties | undefined {
  const area = useSyncExternalStore(subscribe, read, () => "");
  return useMemo(() => {
    if (!area) return undefined;
    const [top, height] = area.split(" ");
    return { "--visible-top": `${top}px`, "--visible-height": `${height}px` } as CSSProperties;
  }, [area]);
}
