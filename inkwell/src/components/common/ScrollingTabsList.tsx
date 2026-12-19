"use client";

import { type ComponentProps, useEffect, useRef } from "react";
import { TabsList } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

// One row of line tabs that scrolls sideways on narrow screens rather than
// wrapping. The bottom padding keeps the active tab's underline inside the
// scrolling box, which would otherwise clip it.
export const ScrollingTabsList = ({
  active,
  className,
  ...props
}: Readonly<ComponentProps<typeof TabsList> & { active?: string }>) => {
  const ref = useRef<HTMLDivElement>(null);

  // A tab past the edge would open hidden, so the active one is brought into
  // view; keyboard focus already scrolls the tab it moves to.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs again when the active tab changes, found in the DOM
  useEffect(() => {
    const tab = ref.current?.querySelector<HTMLElement>("[data-active]");
    tab?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [active]);

  return (
    <TabsList
      ref={ref}
      variant='line'
      className={cn(
        "h-auto! max-w-full flex-nowrap justify-start overflow-x-auto overflow-y-hidden scrollbar-none",
        className,
      )}
      {...props}
    />
  );
};
