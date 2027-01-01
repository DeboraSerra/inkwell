"use client";

import { SidebarMenu } from "@/components/ui/sidebar";
import { useSteadyScroll } from "@/hooks/use-steady-scroll";
import { isInYear } from "@/lib/journal-pages";
import type { JournalInfo } from "@/types/journal.type";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { JournalYear } from "./JournalYear";

// The notebooks, with no more than one year unfolded (F11): the one the reader is in or
// opened last.
export const JournalYears = ({ journals }: Readonly<{ journals: JournalInfo[] }>) => {
  const pathname = usePathname();
  const here = journals.find(({ year }) => isInYear(year, pathname))?.year;
  const [lastHere, setLastHere] = useState(here);
  const [openYear, setOpenYear] = useState(here);
  const holdRow = useSteadyScroll("[data-sidebar=content]");
  // Unfolds on arriving at a notebook, and can still be folded while there.
  if (here !== lastHere) {
    setLastHere(here);
    if (here) setOpenYear(here);
  }

  return (
    <SidebarMenu aria-label='Journals'>
      {journals.map((journal) => (
        <JournalYear
          key={journal.year}
          journal={journal}
          isHere={journal.year === here}
          isOpen={journal.year === openYear}
          onOpenChange={(isOpen, row) => {
            // The year folding may be a long list above this one.
            if (row) holdRow(row);
            setOpenYear(isOpen ? journal.year : undefined);
          }}
        />
      ))}
    </SidebarMenu>
  );
};
