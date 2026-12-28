import { Popover } from "@/components/ui/popover";
import type { SquarePopupState } from "@/types/journal.type";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "cn";
import type { ReactNode } from "react";

// What a page's squares say when hovered or tapped, from useSquarePopup.
// `children` draws the square with that id.
export const SquarePopup = ({
  popup: { handle, isHeld, release },
  children,
}: Readonly<{ popup: SquarePopupState; children: (id: unknown) => ReactNode }>) => (
  <Popover
    handle={handle}
    onOpenChange={(isOpen, details) => {
      if (isHeld && details.reason === "trigger-hover") details.cancel();
      else if (!isOpen) release();
    }}
  >
    {({ payload }) => (
      // Not PopoverContent, whose positioner would still catch the mouse.
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner
          sideOffset={4}
          className={cn("isolate z-50", !isHeld && "pointer-events-none")}
        >
          <PopoverPrimitive.Popup
            data-slot='popover-content'
            className={cn(
              "flex w-64 flex-col gap-2.5 rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
              !isHeld && "pointer-events-none",
            )}
          >
            {children(payload)}
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    )}
  </Popover>
);
