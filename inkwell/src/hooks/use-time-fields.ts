import { isTimeSeparator } from "@/lib/date-input";
import type { KeyboardEvent, RefObject } from "react";

// Moves between the hours and minutes of a time as PartialDateField does: ":" or
// another separator after the hours goes on to the minutes, and Backspace in empty
// minutes goes back. The hours never move on by themselves: "1" can start 10.
export function useTimeFields(hours: RefObject<HTMLInputElement | null>, minutes: RefObject<HTMLInputElement | null>) {
  // Never typed: it only moves on. In empty hours, or in the minutes, it does
  // nothing. With a modifier it's a shortcut, such as ⌘- to zoom out.
  const isSkipped = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!isTimeSeparator(event.key) || event.metaKey || event.ctrlKey || event.altKey) return false;
    event.preventDefault();
    return true;
  };

  const onHoursKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!isSkipped(event) || event.currentTarget.value === "") return;
    minutes.current?.focus();
    minutes.current?.select();
  };

  const onMinutesKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const before = hours.current;
    if (isSkipped(event) || event.key !== "Backspace" || event.currentTarget.value !== "" || !before) return;
    // Or it would delete the hours' last digit too.
    event.preventDefault();
    before.focus();
    before.setSelectionRange(before.value.length, before.value.length);
  };

  return { onHoursKeyDown, onMinutesKeyDown };
}
