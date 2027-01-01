import { bookFlight, shelfSpot } from "@/lib/book-flight";
import { prefersStill } from "@/lib/prefers-still";
import type { PlacedBook } from "@/types/welcome.type";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const OUT_MS = 2300;
// Quicker on the way back.
const BACK = -1.6;
// When each moment of the way comes: drawn out, turned to its cover, open.
const MOMENTS = [0, 0.18, 0.58, 1];
const EASINGS = ["ease-out", "cubic-bezier(.45,.05,.25,1)", "cubic-bezier(.45,.05,.25,1)", "linear"];

const wayOf = (transforms: readonly string[]) => transforms.map((transform, index) => ({ transform, offset: MOMENTS[index], easing: EASINGS[index] }));

// Takes a book from its place on the shelf to open in the middle of the window (F32d), and
// back when it's closed, from wherever it had got to. With reduced motion it's just there.
export function useBookFlight(place: HTMLElement, placed: PlacedBook, onBack: () => void) {
  const spot = useRef(shelfSpot(place, placed));
  const measure = useCallback(() => {
    // A window turned on its side shows the other room, and this place is nowhere.
    if (place.offsetWidth > 0) spot.current = shelfSpot(place, placed);
    return bookFlight(spot.current, { width: globalThis.innerWidth, height: globalThis.innerHeight });
  }, [place, placed]);
  const [flight, setFlight] = useState(measure);
  const [isClosing, setIsClosing] = useState(false);
  // In state, not refs: the dialog only draws them some time after this first runs.
  const [book, setBook] = useState<HTMLDivElement | null>(null);
  const [cover, setCover] = useState<HTMLDivElement | null>(null);
  const playing = useRef<Animation[]>([]);
  const now = useRef(flight);
  now.current = flight;

  useLayoutEffect(() => {
    if (!book || !cover || prefersStill()) return;
    const timing = { duration: OUT_MS, fill: "both" } as const;
    playing.current = [book.animate(wayOf(now.current.frames), timing), cover.animate(wayOf(now.current.coverFrames), timing)];
    return () => {
      for (const animation of playing.current) animation.cancel();
      playing.current = [];
    };
  }, [book, cover]);

  // The window changed size, and the shelf moved under the book.
  useEffect(() => {
    const again = () => setFlight(measure());
    globalThis.addEventListener("resize", again);
    return () => globalThis.removeEventListener("resize", again);
  }, [measure]);
  useLayoutEffect(() => {
    for (const [index, frames] of [flight.frames, flight.coverFrames].entries()) {
      const way = playing.current.at(index)?.effect as KeyframeEffect | null | undefined;
      way?.setKeyframes(wayOf(frames));
    }
  }, [flight]);

  const close = async () => {
    if (isClosing) return;
    setIsClosing(true);
    for (const animation of playing.current) {
      animation.playbackRate = BACK;
      animation.play();
    }
    // Rejected when the book is taken away on its way.
    await Promise.all(playing.current.map(({ finished }) => finished)).catch(() => {});
    onBack();
  };

  return { flight, setBook, setCover, isClosing, close };
}
