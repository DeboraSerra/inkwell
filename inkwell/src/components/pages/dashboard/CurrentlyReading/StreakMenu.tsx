"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CalendarDays, Ellipsis } from "lucide-react";
import { useRef, useState } from "react";
import { StreakLogDialog } from "./StreakLogDialog";

export const StreakMenu = ({ days, firstYear }: Readonly<{ days: string[]; firstYear: number }>) => {
  const [editing, setEditing] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={trigger}
          aria-label='Streak options'
          render={<Button variant='ghost' size='icon-sm' className='cursor-pointer' />}
        >
          <Ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent className='w-fit'>
          <DropdownMenuItem onClick={() => setEditing(true)}>
            <CalendarDays size={16} /> Edit streak log
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <StreakLogDialog
        days={days}
        firstYear={firstYear}
        open={editing}
        onOpenChange={setEditing}
        returnFocus={trigger}
      />
    </>
  );
};
