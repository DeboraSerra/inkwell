"use client";

import { localDay } from "@/components/common/date-input";
import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type RefObject, useRef, useState } from "react";
import { LogBookDialog } from "./LogBookDialog";

// Calendar's own is a new component on each render, so its days would be drawn
// again, and lose the focus, once a day is logged.
const COMPONENTS = { DayButton: CalendarDayButton };

const longDay = (date: Date) =>
  date.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

// Every day something was read, filled in. Picking a day, up to today, opens
// the books read on it; the calendar stays open for the next one.
export function StreakLogDialog({
  days,
  firstYear,
  open,
  onOpenChange,
  returnFocus,
}: Readonly<{
  days: string[];
  firstYear: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The menu's button: its item that opened this is gone by the time it closes.
  returnFocus: RefObject<HTMLElement | null>;
}>) {
  // Kept while the book list closes, which then returns the focus to it.
  const [picked, setPicked] = useState<Date>();
  const [picking, setPicking] = useState(false);
  const calendar = useRef<HTMLDivElement>(null);
  const read = new Set(days);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        // Hidden behind the book list, which is often the smaller of the two.
        className='max-h-[90dvh] overflow-y-auto data-nested-dialog-open:opacity-0'
        finalFocus={returnFocus}
      >
        <DialogHeader>
          <DialogTitle>Edit streak log</DialogTitle>
          <DialogDescription>Pick a day to add or remove the books you read.</DialogDescription>
        </DialogHeader>
        <div ref={calendar}>
          <Calendar
            className='mx-auto bg-transparent [--cell-size:--spacing(9)] max-[359px]:[--cell-size:--spacing(8)]'
            captionLayout='dropdown'
            startMonth={new Date(firstYear, 0)}
            endMonth={new Date()}
            disabled={{ after: new Date() }}
            showOutsideDays={false}
            modifiers={{ read: (date) => read.has(localDay(date)) }}
            modifiersClassNames={{
              read: "[&_button]:bg-primary [&_button]:text-primary-foreground [&_button]:hover:bg-primary/80 [&_button]:hover:text-primary-foreground",
            }}
            labels={{
              labelDayButton: (date, modifiers) =>
                `${modifiers.today ? "Today, " : ""}${longDay(date)}${modifiers.read ? ", read" : ""}`,
            }}
            components={COMPONENTS}
            onDayClick={(date) => {
              setPicked(date);
              setPicking(true);
            }}
          />
        </div>
        {picked && (
          <LogBookDialog
            day={localDay(picked)}
            dayLabel={longDay(picked)}
            open={picking}
            onClose={() => setPicking(false)}
            // Not left to the dialog: the calendar was hidden when it opened.
            finalFocus={() =>
              calendar.current?.querySelector<HTMLElement>(`[data-day="${picked.toLocaleDateString()}"]`) ?? true
            }
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
