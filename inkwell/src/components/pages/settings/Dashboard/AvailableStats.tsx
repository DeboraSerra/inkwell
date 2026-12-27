"use client";

import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { setSectionShown } from "@/server/dashboard/dashboard.controller";
import type { DashboardSection, SectionChoice } from "@/types/dashboard.type";
import { startTransition, useId, useState } from "react";

const LABELS: Record<DashboardSection, string> = {
  calendar: "Calendar",
  months: "Books per month",
  goals: "Reading goals",
  pages: "Total pages",
  formats: "Books by format",
  genres: "Most read genre",
  authors: "Most read author",
};

// What the dashboard shows. Each switch saves at once. One the reader's plan
// leaves out is off and disabled, whatever they chose before.
export const AvailableStats = ({
  choices,
}: Readonly<{ choices: SectionChoice[] }>) => {
  const uid = useId();
  const [stats, setStats] = useState(choices);

  const show = (section: DashboardSection, isShown: boolean) =>
    setStats((prev) =>
      prev.map((it) => (it.section === section ? { ...it, isShown } : it)),
    );

  const toggle = (section: DashboardSection, isShown: boolean) => {
    show(section, isShown);
    startTransition(async () => {
      const { error } = await setSectionShown(section, isShown).catch(() => ({
        error: "That couldn't be saved. Please try again.",
      }));
      if (!error) return;
      show(section, !isShown);
      toast.add({ description: error, type: "error" });
    });
  };

  return (
    <ul className='w-full flex flex-col gap-2 items-end'>
      {stats.map(({ section, isShown, isLocked }) => {
        const id = `${uid}-${section}`;
        return (
          <li key={section} className='flex gap-2 items-center'>
            {isLocked && (
              <span
                id={`${id}-plan`}
                className='rounded-full border px-2 py-0.5 text-xs text-muted-foreground'
              >
                Upgrade plan
              </span>
            )}
            <label htmlFor={id} className='flex gap-2 items-center'>
              <span>{LABELS[section]}</span>
              <Switch
                id={id}
                onCheckedChange={(val) => toggle(section, val)}
                checked={isShown && !isLocked}
                disabled={isLocked}
                aria-describedby={isLocked ? `${id}-plan` : undefined}
              />
            </label>
          </li>
        );
      })}
    </ul>
  );
};
