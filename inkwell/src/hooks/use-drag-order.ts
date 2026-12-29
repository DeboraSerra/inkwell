import { prefersStill } from "@/lib/prefers-still";
import { type KeyboardEvent, type PointerEvent as ReactPointerEvent, useEffect, useLayoutEffect, useRef, useState } from "react";

// How near the list's edge a drag scrolls it, and by how much each frame.
const EDGE = 36;
const SCROLL_STEP = 7;
const DURATION_MS = 180;

const rowsOf = (list: HTMLElement) => [...list.children].filter((row) => row instanceof HTMLElement);
const middleOf = (row: HTMLElement) => row.offsetTop + row.offsetHeight / 2;

// Puts a list in order by dragging its rows by their handles, or with the up and
// down arrows on one. `onMove` gets a row's id and its new place, from 1. The list
// is the scroller, positioned (its rows are measured from it), and the rows that
// can move have their id in `data-drag-id`.
export function useDragOrder(onMove: (id: string, place: number) => void) {
  const list = useRef<HTMLOListElement>(null);
  const [dragged, setDragged] = useState<string>();
  // Where the pointer is, and how far down the row it was pressed.
  const drag = useRef<{ id: string; y: number; grip: number }>(undefined);
  const watching = useRef<AbortController>(null);
  // The handle to focus again: moving a row in the page takes the focus from it.
  const pressed = useRef<string>(undefined);
  const tops = useRef(new Map<string, number>());

  const rowOf = (id: string) => rowsOf(list.current ?? document.createElement("ol")).find((row) => row.dataset.dragId === id);

  // Draws the dragged row under the pointer, wherever its place in the list is.
  const follow = () => {
    const held = drag.current;
    const row = held && rowOf(held.id);
    if (!list.current || !row) return;
    const y = held.y - list.current.getBoundingClientRect().top + list.current.scrollTop - held.grip;
    const last = list.current.scrollHeight - row.offsetHeight;
    row.style.transform = `translateY(${Math.min(Math.max(y, 0), Math.max(last, 0)) - row.offsetTop}px)`;
  };

  // Moves it past every row whose middle the pointer has crossed.
  const place = () => {
    const held = drag.current;
    const row = held && rowOf(held.id);
    if (!list.current || !row) return;
    const rows = rowsOf(list.current);
    const y = held.y - list.current.getBoundingClientRect().top + list.current.scrollTop;
    const from = rows.indexOf(row);
    let to = from;
    while (to < rows.length - 1 && y > middleOf(rows[to + 1])) to++;
    while (to > 0 && y < middleOf(rows[to - 1])) to--;
    if (to !== from) onMove(held.id, to + 1);
    follow();
  };
  // The pointer's listeners outlive the render they were added in.
  const latest = useRef(place);

  useLayoutEffect(() => {
    latest.current = place;
    const before = tops.current;
    tops.current = new Map();
    for (const row of list.current ? rowsOf(list.current) : []) {
      const id = row.dataset.dragId;
      if (!id) continue;
      const from = before.get(id);
      tops.current.set(id, row.offsetTop);
      if (from === undefined || from === row.offsetTop || id === dragged || !(dragged || pressed.current) || prefersStill()) continue;
      row.animate?.([{ transform: `translateY(${from - row.offsetTop}px)` }, { transform: "none" }], { duration: DURATION_MS, easing: "ease-out" });
    }
    follow();
    if (pressed.current) rowOf(pressed.current)?.querySelector<HTMLElement>("[data-drag-handle]")?.focus({ preventScroll: true });
    if (pressed.current && !dragged) {
      rowOf(pressed.current)?.scrollIntoView?.({ block: "nearest" });
      pressed.current = undefined;
    }
  });

  useEffect(() => () => watching.current?.abort(), []);

  const start = (id: string, event: ReactPointerEvent<HTMLElement>) => {
    const row = rowOf(id);
    if (event.button !== 0 || !row || drag.current) return;
    const pointer = event.pointerId;
    drag.current = { id, y: event.clientY, grip: event.clientY - row.getBoundingClientRect().top };
    setDragged(id);
    watching.current = new AbortController();
    const { signal } = watching.current;

    let frame = 0;
    const scroll = () => {
      const box = list.current?.getBoundingClientRect();
      const y = drag.current?.y;
      if (list.current && box && y !== undefined) {
        const by = y < box.top + EDGE ? -SCROLL_STEP : y > box.bottom - EDGE ? SCROLL_STEP : 0;
        const before = list.current.scrollTop;
        if (by) list.current.scrollTop += by;
        if (list.current.scrollTop !== before) latest.current();
      }
      frame = requestAnimationFrame(scroll);
    };
    frame = requestAnimationFrame(scroll);
    signal.addEventListener("abort", () => cancelAnimationFrame(frame));

    const end = (ended: PointerEvent) => {
      if (ended.pointerId !== pointer) return;
      const dropped = rowOf(id);
      if (dropped) dropped.style.transform = "";
      drag.current = undefined;
      setDragged(undefined);
      watching.current?.abort();
    };
    // On the window: a row loses the pointer when it's moved in the page.
    globalThis.addEventListener(
      "pointermove",
      (moved) => {
        if (moved.pointerId !== pointer || !drag.current) return;
        drag.current.y = moved.clientY;
        latest.current();
      },
      { signal },
    );
    globalThis.addEventListener("pointerup", end, { signal });
    globalThis.addEventListener("pointercancel", end, { signal });
  };

  const step = (id: string, event: KeyboardEvent<HTMLElement>) => {
    const by = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!by || !list.current) return;
    event.preventDefault();
    const rows = rowsOf(list.current);
    const to = rows.findIndex((row) => row.dataset.dragId === id) + by;
    if (to < 0 || to >= rows.length) return;
    pressed.current = id;
    onMove(id, to + 1);
  };

  const handleOf = (id: string) => ({
    "data-drag-handle": true,
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => start(id, event),
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => step(id, event),
  });

  return { list, dragged, handleOf };
}
