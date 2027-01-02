"use client";

import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { setJournalSectionShown } from "@/server/notebook/notebook.controller";
import type { JournalChoice } from "@/types/journal.type";
import { startTransition, useId, useState } from "react";

// A switch for each of the journal's sections, which saves at once.
export const JournalSwitches = ({
  choices,
}: Readonly<{ choices: JournalChoice[] }>) => {
  const uid = useId();
  const [sections, setSections] = useState(choices);

  const show = (slug: string, isShown: boolean) =>
    setSections((prev) =>
      prev.map((it) => (it.slug === slug ? { ...it, isShown } : it)),
    );

  const toggle = (slug: string, isShown: boolean) => {
    show(slug, isShown);
    startTransition(async () => {
      const { error } = await setJournalSectionShown(slug, isShown).catch(
        () => ({ error: "That couldn't be saved. Please try again." }),
      );
      if (!error) return;
      show(slug, !isShown);
      toast.add({ description: error, type: "error" });
    });
  };

  return (
      <ul className='flex flex-col items-end gap-2'>
        {sections.map(({ slug, title, isShown }) => (
          <li key={slug}>
            <label
              htmlFor={`${uid}-${slug}`}
              className='flex items-center gap-2'
            >
              <span>{title}</span>
              <Switch
                id={`${uid}-${slug}`}
                checked={isShown}
                onCheckedChange={(next) => toggle(slug, next)}
              />
            </label>
          </li>
        ))}
      </ul>
  );
};
