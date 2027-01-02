import { openPage, viewOf } from "@/lib/journal-pages";
import { prefersStill } from "@/lib/prefers-still";
import type { HeldCorner, LeafHandle, NotebookView, OpenNotebook, PageTurn } from "@/types/journal.type";
import { useRouter } from "next/navigation";
import { usePageGestures } from "./use-page-gestures";
import { type PointerEvent as ReactPointerEvent, useEffect, useLayoutEffect, useRef, useState } from "react";

// Pixels per millisecond that count as a flick, the part of a page to pull for
// it to turn, and the pixels moved back that mean the reader changed their mind.
const FLICK = 0.25;
const ENOUGH = 0.15;
const CHANGED_MIND = 24;
// Less than this is a click.
const STILL_A_CLICK = 5;

// What a notebook shows and the page being turned in it. A turn starts at once
// when both views are loaded, while the address follows. Otherwise the address
// goes first, and the page turns when it arrives, as it does for any other link.
export function usePageTurn(notebook: OpenNotebook) {
  const router = useRouter();
  const frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const leaf = useRef<LeafHandle>(null);
  const [seen, setSeen] = useState(notebook);
  // Everything loaded so far. What just came replaces what was there.
  const [loaded, setLoaded] = useState(notebook);
  const [at, setAt] = useState(notebook.path);
  const [turn, setTurn] = useState<PageTurn>();

  if (seen !== notebook) {
    setSeen(notebook);
    setLoaded({
      ...notebook,
      contents: { ...loaded.contents, ...notebook.contents },
      coverMessage: notebook.coverMessage === undefined ? loaded.coverMessage : notebook.coverMessage,
    });
  }

  // The same as the states, for what runs between renders.
  const now = useRef({ at, turn, loaded });
  const turns = useRef(0);
  const held = useRef<HeldCorner | null>(null);
  // The addresses this notebook asked for itself, whose pages it has turned to.
  const asked = useRef<string[]>([]);
  // The last address whose page came. The same again is a refresh, not a move.
  const arrived = useRef(notebook.path);
  const wantsFocus = useRef(false);
  // The page open before this one.
  const left = useRef<string>(undefined);

  const change = (path: string, next?: PageTurn) => {
    if (path !== now.current.at) left.current = now.current.at;
    now.current = { ...now.current, at: path, turn: next };
    setAt(path);
    setTurn(next);
  };

  const isWide = () =>
    stage.current !== null && getComputedStyle(stage.current).gridTemplateColumns.trim().split(/\s+/).length === 2;

  const isLoaded = ({ isCover, left, right }: NotebookView) => {
    const { contents, coverMessage } = now.current.loaded;
    if (isCover) return coverMessage !== undefined;
    return [left, right].every((page) => !page || page.path in contents);
  };

  // The turn from what's shown to an address, or undefined when nothing turns.
  const turnTo = (to: string, isHeld: boolean): PageTurn | undefined => {
    const { pages } = now.current.loaded;
    const wide = isWide();
    const from = viewOf(pages, now.current.at, wide);
    const target = viewOf(pages, to, wide);
    if (!from || !target || from.place === target.place) return undefined;
    const isForward = target.place > from.place;
    turns.current += 1;
    return {
      id: turns.current,
      isForward,
      isWide: wide,
      isHeld,
      lower: isForward ? from : target,
      upper: isForward ? target : from,
      to,
    };
  };

  const goToAddress = (path: string) => {
    if (!notebook.isExample) router.push(path, { scroll: false });
  };

  const letGo = () => {
    held.current?.listeners.abort();
    held.current = null;
  };

  // A page still turning has landed as soon as the next one starts.
  const goTo = (path: string) => {
    letGo();
    wantsFocus.current = true;
    change(path, prefersStill() ? undefined : turnTo(path, false));
  };

  // Going back to the address still shown brings nothing new, and drops what was
  // on its way.
  const ask = (path: string) => {
    if (notebook.isExample) return;
    asked.current = path === arrived.current ? [] : [...asked.current, path];
  };

  // Turns to a page if it's loaded, for a link that also changes the address.
  const follow = (path: string) => {
    if (held.current || path === now.current.at) return;
    const view = viewOf(now.current.loaded.pages, path, isWide());
    if (!view || !isLoaded(view)) return;
    ask(path);
    goTo(path);
  };

  const settle = (moving: PageTurn, isTurned: boolean, speed = 0) => {
    const done = () => {
      if (now.current.turn?.id === moving.id) change(now.current.at);
    };
    if (leaf.current) leaf.current.settle(isTurned, speed, done);
    else done();
  };

  useLayoutEffect(() => {
    now.current.loaded = loaded;
  }, [loaded]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: once for each page that arrives
  useLayoutEffect(() => {
    const { path } = notebook;
    const isRefresh = arrived.current === path;
    arrived.current = path;
    if (isRefresh && asked.current.length > 0) return;
    if (asked.current.includes(path)) {
      // An earlier one can arrive after the reader has moved on.
      if (asked.current.at(-1) === path) asked.current = [];
      return;
    }
    asked.current = [];
    if (path !== now.current.at) goTo(path);
  }, [notebook]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: once for each turn
  useEffect(() => {
    if (turn && !turn.isHeld) settle(turn, turn.isForward);
  }, [turn]);

  // What had the focus may be on the page that was turned. Back on a list from what one of its
  // lines opens, that line has it, to go on from there.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `at` changes without a turn too
  useEffect(() => {
    if (turn || !wantsFocus.current) return;
    wantsFocus.current = false;
    const lines = stage.current?.querySelectorAll<HTMLElement>("[data-keeps-place]") ?? [];
    const line = [...lines].find((one) => one.getAttribute("href") === left.current && one.checkVisibility?.() !== false);
    (line ?? stage.current?.querySelector("h1"))?.focus();
  }, [turn, at]);

  useEffect(() => () => held.current?.listeners.abort(), []);

  // Where the pointer is, as LeafHandle.follow takes it.
  const edgeAt = (x: number, { isWide: wide, lower }: PageTurn) => {
    const box = frame.current?.getBoundingClientRect();
    if (!box || !stage.current) return 0;
    const page = stage.current.offsetWidth / (wide ? 2 : 1);
    const spine = wide ? box.left + box.width / 2 : box.left + (box.width - page) / 2;
    const edge = (x - spine) / page;
    // The closed notebook slides from the middle as its cover opens (Leaf).
    return wide && lower.isCover ? (edge + 0.25) / 0.75 : edge;
  };

  const move = (corner: HeldCorner, event: PointerEvent) => {
    if (Math.abs(event.clientX - corner.startX) > STILL_A_CLICK) corner.isMoved = true;
    if (!corner.isMoved) return;
    const elapsed = event.timeStamp - corner.time;
    if (elapsed > 0) corner.speed = (event.clientX - corner.x) / elapsed;
    corner.x = event.clientX;
    corner.time = event.timeStamp;
    corner.furthest = Math.max(corner.furthest, (corner.x - corner.startX) * (corner.turn.isForward ? -1 : 1));
    leaf.current?.follow(Math.min(1, Math.max(-1, edgeAt(corner.x, corner.turn) + corner.shift)));
  };

  const release = (corner: HeldCorner, time: number, isCancelled = false) => {
    if (held.current !== corner) return;
    letGo();
    const moving = corner.turn;
    const { isForward, to } = moving;
    const page = (stage.current?.offsetWidth ?? 1) / (moving.isWide ? 2 : 1);
    const ahead = isForward ? -1 : 1;
    // Held still before letting go isn't a flick.
    const speed = isCancelled || time - corner.time > 80 ? 0 : corner.speed;
    const pulled = (corner.x - corner.startX) * ahead;
    const isPulled = pulled / page > ENOUGH && corner.furthest - pulled < CHANGED_MIND;
    const isKept = Math.abs(speed) > FLICK ? speed * ahead > 0 : isPulled;
    const isDone = !isCancelled && (!corner.isMoved || isKept);
    if (isDone) {
      wantsFocus.current = true;
      ask(to);
      change(to, moving);
      goToAddress(to);
    }
    settle(moving, isDone === isForward, (-speed * 1000) / (page * 2));
  };

  const besides = () => {
    const opened = openPage(now.current.loaded.pages, now.current.at);
    return isWide() ? opened?.besideSpread : opened;
  };

  // Puts a page in the reader's hand, by its corner or from anywhere on it.
  // Without motion, or when the next page isn't loaded, there's nothing to lift,
  // and the page changes on the click or after the swipe.
  const lift = (
    event: Pick<PointerEvent, "pointerId" | "isPrimary" | "clientX" | "timeStamp">,
    side: "previous" | "next",
    by: "corner" | "swipe",
    holder: HTMLElement | null,
  ) => {
    const to = besides()?.[side]?.path;
    if (!to || held.current || !event.isPrimary || prefersStill()) return false;
    const moving = turnTo(to, true);
    if (!moving || !isLoaded(moving.isForward ? moving.upper : moving.lower)) return false;
    holder?.setPointerCapture(event.pointerId);
    // Lying flat, its edge is on the right, or on the left: past the spine, which
    // is all there is to see on one page.
    const flat = moving.isForward ? 1 : moving.isWide ? -1 : 0;
    const isSwipe = by === "swipe";
    const { pointerId, clientX, timeStamp } = event;
    const listeners = new AbortController();
    const corner: HeldCorner = {
      turn: moving,
      startX: clientX,
      x: clientX,
      furthest: 0,
      time: timeStamp,
      speed: 0,
      isMoved: isSwipe,
      shift: isSwipe ? flat - edgeAt(clientX, moving) : 0,
      listeners,
    };
    held.current = corner;
    change(now.current.at, moving);
    // On the window: the corner can lose the pointer, and would miss its release.
    const { signal } = listeners;
    const listen = (name: "pointermove" | "pointerup" | "pointercancel", act: (event: PointerEvent) => void) =>
      globalThis.addEventListener(name, (moved) => moved.pointerId === pointerId && act(moved), { signal });
    listen("pointermove", (moved) => {
      // Let go where it couldn't be seen, such as outside the window.
      if (moved.buttons === 0) release(corner, moved.timeStamp);
      else move(corner, moved);
    });
    listen("pointerup", (up) => release(corner, up.timeStamp));
    listen("pointercancel", (lost) => release(corner, lost.timeStamp, true));
    globalThis.addEventListener("blur", (left) => release(corner, left.timeStamp, true), { signal });
    globalThis.addEventListener("keydown", (key) => key.key === "Escape" && release(corner, key.timeStamp, true), { signal });
    return true;
  };

  const step = (side: "previous" | "next") => {
    const to = besides()?.[side]?.path;
    if (!to || held.current) return;
    follow(to);
    goToAddress(to);
  };

  const grabbed = useRef(false);
  const corner = (side: "previous" | "next") => ({
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      grabbed.current = event.button === 0 && lift(event, side, "corner", event.currentTarget);
    },
    onClick: () => {
      if (!grabbed.current) step(side);
    },
  });

  const swipe = usePageGestures({
    isInDialog: notebook.isExample,
    stage,
    step,
    lift: (event, side) => lift(event, side, "swipe", stage.current),
  });

  return { frame, stage, leaf, at, turn, loaded, follow, corner, swipe };
}
