"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { saveGoals } from "@/server/goals/goal.controller";
import { GOAL_KINDS } from "@/server/goals/goal.rules";
import type { GoalKind, GoalsOfYear, SaveGoalsResult } from "@/types/goals.type";
import { Edit } from "lucide-react";
import { type SubmitEvent, useEffect, useId, useRef, useState, useTransition } from "react";

const LABELS: Record<GoalKind, string> = {
  year: "Books per year",
  month: "Books per month",
  day: "Percentage per day",
};

// A year's goals, which its Edit button turns into fields. A blank one is no goal.
export function YearGoals({ year, goals }: Readonly<GoalsOfYear>) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const editButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  const [isEditing, setIsEditing] = useState(false);
  const [problem, setProblem] = useState<SaveGoalsResult>({});
  const [isSaving, startSaving] = useTransition();

  // What had the focus is gone after each switch.
  useEffect(() => {
    if (isEditing) form.current?.querySelector("input")?.focus();
    else if (wasEditing.current) editButton.current?.focus();
    wasEditing.current = isEditing;
  }, [isEditing]);

  const close = () => {
    setProblem({});
    setIsEditing(false);
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Ignored rather than disabled while saving, which would drop the focus.
    if (isSaving) return;
    const fields = new FormData(event.currentTarget);
    const read = (kind: GoalKind) => String(fields.get(kind) ?? "");
    startSaving(async () => {
      const result = await saveGoals(year, { year: read("year"), month: read("month"), day: read("day") });
      if (result.error || result.errors) {
        setProblem(result);
        return;
      }
      close();
      toast.add({ description: `Your ${year} goals are saved.` });
    });
  };

  const rows = (
    <ul className='flex flex-col gap-2'>
      {GOAL_KINDS.map((kind) => {
        const error = problem.errors?.[kind];
        return (
          <li key={kind}>
            <div className='flex items-center justify-between gap-2'>
              <h4 id={`${id}-${kind}`} className='font-bold'>
                {LABELS[kind]}:{" "}
              </h4>
              {isEditing ? (
                <Input
                  name={kind}
                  aria-labelledby={`${id}-${kind} ${id}-year-shown`}
                  inputMode='numeric'
                  autoComplete='off'
                  // 1Password ignores autoComplete.
                  data-1p-ignore
                  maxLength={4}
                  defaultValue={goals[kind] ?? ""}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${id}-${kind}-error` : undefined}
                  className='w-16 text-right'
                />
              ) : (
                <p>{goals[kind] ?? <span className='text-muted-foreground'>Not set</span>}</p>
              )}
            </div>
            {error && (
              <p id={`${id}-${kind}-error`} role='alert' className='text-right text-sm text-destructive'>
                {error}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className='flex flex-col gap-4 items-end py-3 not-first:border-t'>
      <h3 className='font-bold flex gap-1 items-center'>
        <span id={`${id}-year-shown`}>{year}</span>
        {!isEditing && (
          <Button
            ref={editButton}
            variant='ghost'
            size='icon'
            aria-label={`Edit ${year} goals`}
            onClick={() => setIsEditing(true)}
          >
            <Edit size={16} />
          </Button>
        )}
      </h3>
      {isEditing ? (
        <form ref={form} onSubmit={handleSubmit} noValidate aria-busy={isSaving} className='flex flex-col gap-4'>
          {rows}
          {problem.error && (
            <p role='alert' className='text-right text-sm text-destructive'>
              {problem.error}
            </p>
          )}
          <div className='flex justify-end gap-2'>
            <Button type='button' variant='ghost' onClick={close}>
              Cancel
            </Button>
            <Button type='submit'>Save</Button>
          </div>
        </form>
      ) : (
        rows
      )}
    </div>
  );
}
