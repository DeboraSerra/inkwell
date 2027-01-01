"use client";

import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { useIsExample } from "@/hooks/use-is-example";
import { cn } from "cn";
import type { ReactNode } from "react";

// A drawer's front, with its brass handle.
export const DRAWER = cn(
  "relative flex size-full items-start rounded-[3px] bg-(--drawer) px-1.5 pt-1 inset-shadow-[0_1px_0_#ffffff40,0_-2px_0_#00000033]",
  "after:absolute after:bottom-[12%] after:left-1/2 after:h-[16%] after:w-7 after:-translate-x-1/2 after:rounded-b-full after:bg-(--brass) after:shadow-[0_1px_1px_#00000066] after:content-['']",
);

// One with a label, cut when it's long. On hover or a tap it says it whole, with `children`.
export const Drawer = ({
  label,
  isMuted = false,
  count,
  title,
  children,
}: Readonly<{ label: string; isMuted?: boolean; count?: number; title: string; children: ReactNode }>) => (
  <Popover>
    <PopoverTrigger openOnHover delay={200} className={cn(DRAWER, "cursor-pointer text-left focus-ring hover:bg-(--drawer-open) data-popup-open:bg-(--drawer-open)")}>
      <span className='flex h-[58%] w-full min-w-0 items-center gap-1 rounded-[2px] border border-(--brass) bg-background px-1.5 leading-none'>
        <span className={cn("min-w-0 grow truncate py-1 pr-0.5", isMuted && "text-muted-foreground")}>{label}</span>{" "}
        {count !== undefined && <span className='shrink-0 font-bold'>{count}</span>}
      </span>
    </PopoverTrigger>
    {/* An example's has no links in it to scroll to. */}
    <PopoverContent tabIndex={useIsExample() ? 0 : undefined} className='max-h-(--available-height) w-64 overflow-y-auto'>
      <PopoverTitle className='wrap-anywhere'>{title}</PopoverTitle>
      {children}
    </PopoverContent>
  </Popover>
);
