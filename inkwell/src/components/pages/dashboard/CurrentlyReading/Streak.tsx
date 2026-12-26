"use client";

import { useToday } from "@/hooks/useToday";
import { currentStreak, lastSevenDays } from "@/server/stats/stats.rules";
import type { ReadingStreak } from "@/types/stats.type";
import { cn } from "cn";
import { Zap } from "lucide-react";

// The reader's days in a row, and the last seven days with today at the end.
export const Streak = ({ streak }: Readonly<{ streak: ReadingStreak }>) => {
  const today = useToday();
  const length = currentStreak(streak, today);
  const week = lastSevenDays(streak, today);
  return (
    <div className='flex flex-col gap-2'>
      <p className='font-semibold'>{length} day streak</p>
      <div className='flex gap-1.5'>
        <span className='sr-only'>
          Read on {week.filter(({ read }) => read).length} of the last 7 days
        </span>
        {week.map(({ day, read }) => (
          <span
            key={day}
            aria-hidden
            className={cn(
              "relative flex size-4.5 items-center justify-center rounded-full",
              read
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
            <Zap size={10} />
          </span>
        ))}
      </div>
    </div>
  );
};
