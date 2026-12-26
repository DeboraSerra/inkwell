"use client";

import { Frame } from "@/components/common/Frame";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToday } from "@/hooks/useToday";
import { rememberGoalTab } from "@/server/goals/goal.controller";
import { GOAL_KINDS } from "@/server/goals/goal.rules";
import type { GoalKind } from "@/types/goals.type";
import type { RecentProgress, YearProgress } from "@/types/stats.type";
import { useState } from "react";
import { GoalProgress } from "./GoalProgress";

const LABELS: Record<GoalKind, string> = { year: "Year", month: "Month", day: "Day" };

// This year's goals, one at a time, with the tabs beside the frame's title. The
// one picked is remembered.
export function GoalTabs({
  progress: { year, finished, goals },
  recent: { months, days },
  initial,
  title,
  className,
}: Readonly<{
  progress: YearProgress;
  recent: RecentProgress;
  initial: GoalKind;
  title: string;
  className?: string;
}>) {
  const [kind, setKind] = useState(initial);
  const today = useToday();
  const done: Record<GoalKind, number> = {
    year: finished,
    month: months[today.slice(0, 7)] ?? 0,
    day: days[today] ?? 0,
  };
  return (
    <Tabs
      value={kind}
      onValueChange={(value: GoalKind) => {
        setKind(value);
        // Losing the choice only means the default next time.
        rememberGoalTab(value).catch(() => undefined);
      }}
      className={className}
    >
      <Frame
        title={title}
        action={
          <TabsList aria-label='Goal shown' variant='pill' className='self-start'>
            {GOAL_KINDS.map((value) => (
              // Darker than its default, which is too faint on the light theme.
              <TabsTrigger key={value} value={value} className='px-2 text-foreground/80'>
                {LABELS[value]}
              </TabsTrigger>
            ))}
          </TabsList>
        }
      >
        {GOAL_KINDS.map((value) => (
          <TabsContent key={value} value={value} className='flex w-full flex-col rounded-md focus-ring'>
            <GoalProgress kind={value} year={year} done={done[value]} goal={goals[value]} isOpen isThisYear />
          </TabsContent>
        ))}
      </Frame>
    </Tabs>
  );
}
