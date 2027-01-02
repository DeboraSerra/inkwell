"use client";

import { Button } from "@/components/ui/button";
import { useNightPaused } from "@/hooks/use-night-paused";
import { Pause, Play } from "lucide-react";
import type { ReactNode } from "react";

// The public home page's room, and the button that stops what moves in it (WCAG 2.2.2).
// With reduced motion nothing moves, so there's no button.
export const Room = ({ actions, children }: Readonly<{ actions: ReactNode; children: ReactNode }>) => {
  const [isPaused, setPaused] = useNightPaused();
  const Icon = isPaused ? Play : Pause;
  return (
    <main data-paused={isPaused || undefined} className='group/room relative w-full'>
      <h1 className='sr-only'>Inkwell</h1>
      {/* It's always night here, whatever the theme. */}
      <div className='dark absolute inset-x-4 top-4 z-10 flex items-center justify-end gap-2'>
        {actions}
        <Button
          size='icon'
          variant='ghost'
          aria-label={isPaused ? "Play the movement" : "Pause the movement"}
          onClick={() => setPaused(!isPaused)}
          className='order-first mr-auto size-8 bg-black/50 text-foreground hover:bg-black/70 motion-reduce:hidden dark:hover:bg-black/70'
        >
          <Icon aria-hidden />
        </Button>
      </div>
      {children}
    </main>
  );
};
