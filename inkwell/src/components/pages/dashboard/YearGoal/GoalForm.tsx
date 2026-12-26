"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { setGoal } from "@/server/goals/goal.controller";
import type { GoalKind } from "@/types/goals.type";
import { type SubmitEvent, useId, useState, useTransition } from "react";

const LABELS: Record<GoalKind, (year: number) => string> = {
  year: (year) => `Books to read in ${year}`,
  month: (year) => `Books to read each month in ${year}`,
  day: (year) => `Percentage to read each day in ${year}`,
};

// Sets a goal while there's none. Changing it is in settings.
export function GoalForm({
  kind,
  year,
  onSaved,
}: Readonly<{ kind: GoalKind; year: number; onSaved: () => void }>) {
  const id = useId();
  const [error, setError] = useState<string>();
  const [isSaving, startSaving] = useTransition();

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Ignored rather than disabled while saving, which would drop the focus.
    if (isSaving) return;
    const target = new FormData(event.currentTarget).get("target");
    startSaving(async () => {
      const { error: problem } = await setGoal(kind, year, target);
      setError(problem);
      if (problem) return;
      toast.add({ description: `Your ${year} goal is saved.` });
      onSaved();
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={isSaving} className='flex flex-col items-center gap-2'>
      <label htmlFor={id} className='text-center text-sm font-medium'>
        {LABELS[kind](year)}
      </label>
      <div className='flex items-center gap-2'>
        <Input
          id={id}
          name='target'
          inputMode='numeric'
          autoComplete='off'
          // 1Password ignores autoComplete.
          data-1p-ignore
          maxLength={4}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className='w-20'
        />
        <Button type='submit'>Set goal</Button>
      </div>
      {error && (
        <p id={`${id}-error`} role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      )}
    </form>
  );
}
