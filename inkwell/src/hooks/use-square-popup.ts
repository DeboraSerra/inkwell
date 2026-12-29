import { Popover } from "@base-ui/react/popover";
import { useState } from "react";

// One popup for all of a page's squares, each known by its id (SquarePopup). Only
// hovered, it lets the mouse through to the squares under it. A click or a tap
// holds it on that square, so what's in it can be reached.
export function useSquarePopup() {
  const [handle] = useState(() => Popover.createHandle<unknown>());
  const [held, setHeld] = useState<string>();
  return {
    handle,
    isHeld: held !== undefined,
    toggle: (id: string) => setHeld(held === id ? undefined : id),
    release: () => setHeld(undefined),
  };
}
