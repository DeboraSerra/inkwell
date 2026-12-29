"use client";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  isPageOpen,
  journalPages,
  journalPath,
  shownSections,
} from "@/lib/journal-pages";
import type { JournalInfo } from "@/types/journal.type";
import { ChevronRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SidebarLink } from "./SidebarLink";

// A year's notebook, folded until the reader is in it or opens it: its
// cover and contents, then the first page of each section. The narrow sidebar has a small
// notebook instead, which opens the cover.
export const JournalYear = ({ journal: { year, hidden } }: Readonly<{ journal: JournalInfo }>) => {
  const pathname = usePathname();
  const { state, isMobile } = useSidebar();
  const isHere = `${pathname}/`.startsWith(`${journalPath(year)}/`);
  const [wasHere, setWasHere] = useState(isHere);
  const [isOpen, setIsOpen] = useState(isHere);
  // Unfolds on arriving at the notebook, and can still be folded while there.
  if (isHere !== wasHere) {
    setWasHere(isHere);
    if (isHere) setIsOpen(true);
  }

  if (state === "collapsed" && !isMobile) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          tooltip={`Journal ${year}`}
          isActive={isHere}
          render={
            <SidebarLink
              href={journalPath(year)}
              aria-label={`Journal ${year}`}
              aria-current={isHere ? "true" : undefined}
            />
          }
        >
          <span className='-m-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-l-4 border-current text-[0.625rem] leading-none'>
            {String(year).slice(-2)}
          </span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={setIsOpen}
      className='group/collapsible'
      render={<SidebarMenuItem />}
    >
      <SidebarGroup>
        <SidebarGroupLabel className='group/label text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground cursor-pointer'>
          <CollapsibleTrigger className='flex items-center cursor-pointer w-full rounded-sm focus-ring'>
            {year}
            <ChevronRight
              size={16}
              aria-hidden
              className='ml-auto transition-transform group-data-open/collapsible:rotate-90'
            />
          </CollapsibleTrigger>
        </SidebarGroupLabel>
        <CollapsibleContent>
          <SidebarGroupContent>
            <SidebarMenuSub className='mr-0 pr-0'>
              {/* A section's first page stands for all of it. */}
              {journalPages(year, shownSections().filter(({ slug }) => !hidden.includes(slug))).filter(({ number }) => number === 1).map((page) => {
                const isActive = isPageOpen(page, pathname);
                return (
                  <SidebarMenuSubItem key={page.path}>
                    <SidebarMenuSubButton
                      className='h-auto min-h-7 py-1'
                      isActive={isActive}
                      render={
                        <SidebarLink
                          href={page.path}
                          prefetch={false}
                          aria-current={isActive ? "page" : undefined}
                        />
                      }
                    >
                      {page.title}
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                );
              })}
            </SidebarMenuSub>
          </SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  );
};
