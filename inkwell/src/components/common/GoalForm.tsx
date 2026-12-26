"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { setYearlyGoal } from "@/server/goals/goal.controller";
import { type SubmitEvent, useId, useState, useTransition } from "react";

// Sets or changes how many books to finish this year: on the dashboard while
// there's no goal, and in settings.
export function GoalForm({
  year,
  goal,
  onSaved,
}: Readonly<{ year: number; goal: number | null; onSaved?: () => void }>) {
  const id = useId();
  const [error, setError] = useState<string>();
  const [isSaving, startSaving] = useTransition();

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Ignored rather than disabled while saving, which would drop the focus.
    if (isSaving) return;
    const books = new FormData(event.currentTarget).get("books");
    startSaving(async () => {
      const { error: problem } = await setYearlyGoal(books);
      setError(problem);
      if (problem) return;
      toast.add({ description: `Your ${year} goal is saved.` });
      onSaved?.();
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={isSaving} className='flex flex-col items-end gap-2'>
      <label htmlFor={id} className='text-sm font-medium'>
        Books to read in {year}
      </label>
      <div className='flex items-center gap-2'>
        <Input
          id={id}
          name='books'
          inputMode='numeric'
          autoComplete='off'
          maxLength={4}
          defaultValue={goal ?? ""}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className='w-20'
        />
        <Button type='submit'>{goal === null ? "Set goal" : "Save"}</Button>
      </div>
      {error && (
        <p id={`${id}-error`} role='alert' className='text-sm text-destructive'>
          {error}
        </p>
      )}
    </form>
  );
}
