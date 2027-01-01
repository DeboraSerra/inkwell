import { CONTENTS_PATH, COVER_PATH } from "@/lib/example-journal";
import { journalFlight } from "@/lib/journal-flight";
import { prefersStill } from "@/lib/prefers-still";
import type { JournalFoot } from "@/types/welcome.type";
import { useLayoutEffect, useRef, useState } from "react";

const OUT_MS = 1500;
const BACK_MS = 1000;
// How long its cover is seen before it opens.
const COVER_MS = 350;
// As long as the notebook takes to close its cover (journal/Leaf.tsx).
const CLOSING_MS = 850;

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const coverOf = (notebook: HTMLElement) => notebook.querySelector<HTMLElement>("section[aria-label^='Cover']");

// Takes the closed journal from where it lies in the room to the middle of the window, where
// it opens to its contents (F32e), and back once closed. With reduced motion it's just open.
export function useJournalFlight(picture: HTMLElement, foot: JournalFoot, onBack: () => void) {
  const [path, setPath] = useState(() => (prefersStill() ? CONTENTS_PATH : COVER_PATH));
  const [isClosing, setIsClosing] = useState(false);
  // In state, not a ref: the dialog only draws it some time after this first runs.
  const [notebook, setNotebook] = useState<HTMLDivElement | null>(null);
  const coming = useRef<Animation>(null);
  const isLeaving = useRef(false);

  const fly = (element: HTMLElement, options: KeyframeAnimationOptions) => {
    const cover = coverOf(element)?.getBoundingClientRect();
    if (!cover) return null;
    const around = element.getBoundingClientRect();
    const { origin, thickness, frames } = journalFlight(picture.getBoundingClientRect(), foot, cover, around);
    element.style.transformOrigin = origin;
    // For the sides, only there while it flies (JournalSides.tsx).
    const sizes = { left: cover.left - around.left, top: cover.top - around.top, width: cover.width, height: cover.height, thickness };
    for (const [name, size] of Object.entries(sizes)) element.style.setProperty(`--${name}`, `${size}px`);
    element.dataset.flying = "";
    return element.animate(frames, { easing: "cubic-bezier(0.5, 0, 0.2, 1)", fill: "both", ...options });
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: once, when the notebook is there
  useLayoutEffect(() => {
    if (!notebook || prefersStill()) return;
    const flight = fly(notebook, { duration: OUT_MS });
    coming.current = flight;
    const open = async () => {
      await flight?.finished;
      if (isLeaving.current) return;
      coming.current = null;
      // Or what's inside would stay a layer of its own, and its popups would be blurred.
      flight?.cancel();
      delete notebook.dataset.flying;
      await wait(COVER_MS);
      if (!isLeaving.current) setPath(CONTENTS_PATH);
    };
    // Rejected when the page is left meanwhile.
    open().catch(() => {});
    return () => flight?.cancel();
  }, [notebook]);

  const close = async () => {
    if (isLeaving.current) return;
    isLeaving.current = true;
    setIsClosing(true);
    if (notebook && !prefersStill()) {
      const flight = coming.current;
      // Still on its way, it turns back from there.
      if (flight) flight.reverse();
      else if (!coverOf(notebook)) {
        setPath(COVER_PATH);
        await wait(CLOSING_MS);
      }
      await (flight ?? fly(notebook, { duration: BACK_MS, direction: "reverse" }))?.finished.catch(() => {});
    }
    onBack();
  };

  return { path, setNotebook, isClosing, close };
}
