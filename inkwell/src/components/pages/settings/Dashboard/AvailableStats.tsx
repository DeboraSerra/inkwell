"use client";

import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { setSectionShown } from "@/server/dashboard/dashboard.controller";
import type { DashboardSetting, SectionChoice } from "@/types/dashboard.type";
import { startTransition, useId, useState } from "react";

const LABELS: Record<DashboardSetting, string> = {
  calendar: "Calendar",
  months: "Books per month",
  goals: "Reading goals",
  pages: "Total pages",
  formats: "Books by format",
  genres: "Most read genre",
  authors: "Most read author",
  challenges: "Reading challenges",
  "challenge:ALPHABET": "Alphabet",
  "challenge:TROPES": "Trope",
  "challenge:BINGO": "Bingo",
  "challenge:AUTHORS": "Author",
  "challenge:GENRES": "Genre",
  "challenge:CUSTOM": "Custom",
};

// What the dashboard shows. Each switch saves at once. One the reader's plan
// leaves out is off and disabled, whatever they chose before. The kinds of challenge are
// under their section's, while it's on (F36).
export const AvailableStats = ({
  choices,
}: Readonly<{ choices: SectionChoice[] }>) => {
  const uid = useId();
  const [stats, setStats] = useState(choices);

  const show = (section: DashboardSetting, isShown: boolean) =>
    setStats((prev) =>
      prev.map((it) => (it.section === section ? { ...it, isShown } : it)),
    );

  const toggle = (section: DashboardSetting, isShown: boolean) => {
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

  const switchOf = ({ section, isShown, isLocked }: SectionChoice) => {
    const id = `${uid}-${section}`;
    return (
      <div className='flex gap-2 items-center'>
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
      </div>
    );
  };
  const isKind = ({ section }: SectionChoice) =>
    section.startsWith("challenge:");

  return (
    <ul className='w-full flex flex-col gap-2 items-end'>
      {stats
        .filter((stat) => !isKind(stat))
        .map((stat) => (
          <li key={stat.section} className='flex flex-col items-end gap-2'>
            {switchOf(stat)}
            {stat.section === "challenges" &&
              stat.isShown &&
              !stat.isLocked && (
                <ul
                  aria-label='Challenges shown'
                  className='flex flex-col items-end gap-2 border-e pe-4 text-sm'
                >
                  {stats.filter(isKind).map((kind) => (
                    <li key={kind.section}>{switchOf(kind)}</li>
                  ))}
                </ul>
              )}
          </li>
        ))}
    </ul>
  );
};
