"use client";

import {
  anglesAt,
  endsAt,
  fullTurn,
  glide,
  HARD,
  progressAtEdge,
  SOFT,
  shadesAt,
  stripsOf,
} from "@/lib/page-bend";
import type { LeafHandle, PageTurn } from "@/types/journal.type";
import { cn } from "cn";
import { type Ref, useImperativeHandle, useLayoutEffect, useRef } from "react";

// For a whole turn; one let go halfway takes less.
const TURN_MS = 850;
const SIDES = ["front", "back"] as const;

const SHADES = [
  { kind: "even", front: "bg-black", back: "bg-black" },
  { kind: "start", front: "bg-linear-to-l from-transparent to-black", back: "bg-linear-to-r from-transparent to-black" },
  { kind: "end", front: "bg-linear-to-r from-transparent to-black", back: "bg-linear-to-l from-transparent to-black" },
];

// A picture of a page: what's in it can't be found, or answer for the real one.
const copyOf = (page: Element) => {
  const copy = page.cloneNode(true) as HTMLElement;
  for (const element of [copy, ...copy.querySelectorAll("[id], [name]")]) {
    element.removeAttribute("id");
    element.removeAttribute("name");
  }
  copy.style.position = "absolute";
  copy.style.visibility = "visible";
  return copy;
};

// The page that turns around the spine, over the notebook. It's copied once into
// upright strips that bend it, from the two sides the notebook keeps out of
// sight (data-side). The cover is one stiff board.
export const Leaf = ({ handle, turn }: Readonly<{ handle: Ref<LeafHandle>; turn: PageTurn }>) => {
  const { isWide, lower, isForward } = turn;
  const isHard = lower.isCover;
  const softness = isHard ? HARD : SOFT;
  const isBack = !isForward;
  const strips = stripsOf(softness);
  const leaf = useRef<HTMLDivElement>(null);
  const widths = useRef<number[]>([]);
  const progress = useRef<number>(null);
  const frame = useRef(0);
  // The fall that is running, so strict mode's second mount carries on with it.
  const falling = useRef<FrameRequestCallback>(null);

  const draw = (value: number) => {
    progress.current = value;
    const angles = anglesAt(value, softness, isBack);
    const shades = shadesAt(value, angles);
    let [x, z] = [0, 0];
    leaf.current?.querySelectorAll<HTMLElement>("[data-strip]").forEach((strip, index) => {
      strip.style.transform = `translate3d(${x}px,0,${z}px) rotateY(${-angles[index]}rad)`;
      const { start, end } = shades[index];
      const even = Math.min(start, end);
      // Over the even shade, this much more makes a straight line up to the other.
      const opacity: Record<string, number> = { even, start: (start - even) / (1 - even), end: (end - even) / (1 - even) };
      // Only opacity and transforms change, which need no repainting.
      strip.querySelectorAll<HTMLElement>("[data-shade]").forEach((shade) => {
        shade.style.opacity = String(opacity[shade.dataset.shade ?? ""]);
      });
      x += widths.current[index] * Math.cos(angles[index]);
      z += widths.current[index] * Math.sin(angles[index]);
    });
    // Closed, the notebook is in the middle; it slides as the cover opens.
    const stage = leaf.current?.parentElement;
    if (stage && isWide && isHard) {
      const edge = endsAt(value, softness, isBack).at(-1) ?? 0;
      stage.style.translate = `${-12.5 * (1 + edge)}%`;
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: once, before the first paint
  useLayoutEffect(() => {
    const element = leaf.current;
    const stage = element?.parentElement;
    if (!element || !stage) return;
    const pageWidth = element.offsetWidth;
    // On whole pixels, or the text on either side of a cut doesn't meet.
    const cuts = [...strips, strips.length].map((index) => Math.round((index * pageWidth) / strips.length));
    widths.current = strips.map((index) => cuts[index + 1] - cuts[index]);
    element.querySelectorAll<HTMLElement>("[data-strip]").forEach((strip, index) => {
      strip.style.width = `${widths.current[index]}px`;
      for (const side of SIDES) {
        const page = stage.querySelector(`[data-side=${side}]`)?.firstElementChild;
        if (!page) continue;
        const copy = copyOf(page);
        if (isHard && side === "back") copy.style.inset = "0.5rem 0 0.5rem 0.5rem";
        else {
          copy.style.insetBlock = "0";
          copy.style.left = `${side === "front" ? -cuts[index] : cuts[index + 1] - pageWidth}px`;
          copy.style.width = `${pageWidth}px`;
        }
        strip.querySelector(`[data-face=${side}]`)?.replaceChildren(copy);
      }
    });
    draw(progress.current ?? (isBack ? fullTurn(softness, isBack, isWide) : 0));
    if (falling.current) frame.current = requestAnimationFrame(falling.current);
    return () => {
      cancelAnimationFrame(frame.current);
      stage.style.translate = "";
    };
  }, []);

  useImperativeHandle(handle, () => ({
    follow: (edge) => draw(Math.min(fullTurn(softness, isBack, isWide), progressAtEdge(edge, softness, isBack))),
    settle: (isTurned, speed, done) => {
      const start = progress.current ?? 0;
      const end = isTurned ? fullTurn(softness, isBack, isWide) : 0;
      const ms = TURN_MS * Math.max(0.3, Math.abs(end - start));
      const way = glide(start, end, (speed * ms) / 1000);
      const began = performance.now();
      const fall = (now: number) => {
        const time = Math.min(1, Math.max(0, (now - began) / ms));
        if (time === 1) {
          falling.current = null;
          done();
          return;
        }
        draw(way(time));
        frame.current = requestAnimationFrame(fall);
      };
      cancelAnimationFrame(frame.current);
      falling.current = fall;
      frame.current = requestAnimationFrame(fall);
    },
  }));

  return (
    <div
      ref={leaf}
      inert
      aria-hidden
      className={cn(
        "pointer-events-none absolute z-10 perspective-[2400px]",
        isWide ? "left-1/2 perspective-origin-left" : "left-0",
        isHard ? "-inset-y-2 -right-2" : "inset-y-0 right-0",
        isHard && !isWide && "-left-2",
      )}
    >
      {/* Its own transform: Safari drops the perspective without one. */}
      <div className='absolute inset-0 translate-z-0 transform-3d'>
        {strips.map((index) => {
          // Each strip runs a pixel under the next, which is always nearer the reader.
          const isEdge = index === strips.length - 1;
          const after = isEdge ? 0 : 1;
          const corners = {
            front: isEdge && (isHard ? "rounded-r-xl" : "rounded-r-sm"),
            back: isEdge && (isHard ? "rounded-l-xl" : "rounded-l-sm"),
          };
          return (
            <div key={index} data-strip className='absolute inset-y-0 left-0 origin-left transform-3d will-change-transform'>
              {SIDES.map((side) => (
                <div
                  key={side}
                  style={{ right: -after }}
                  className={cn(
                    "absolute inset-y-0 left-0 overflow-hidden backface-hidden",
                    side === "back" && "rotate-y-180",
                    side === "back" && isHard && "bg-big-stone-800",
                    corners[side],
                  )}
                >
                  <div
                    data-face={side}
                    style={side === "front" ? { left: 0, right: after } : { left: after, right: 0 }}
                    className='absolute inset-y-0'
                  />
                </div>
              ))}
              {/* Each a hair above the page, since Safari can't order layers at the same depth.
                  They don't overlap like the paper does, or each cut gets a dark line. */}
              {SIDES.flatMap((side) =>
                SHADES.map((shade, level) => (
                  <div
                    key={`${side}-${shade.kind}`}
                    data-shade={shade.kind}
                    style={{ transform: `${side === "back" ? "rotateY(180deg) " : ""}translateZ(${(level + 1) * 0.2}px)` }}
                    className={cn("absolute inset-0 backface-hidden will-change-[opacity]", shade[side], corners[side])}
                  />
                )),
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
