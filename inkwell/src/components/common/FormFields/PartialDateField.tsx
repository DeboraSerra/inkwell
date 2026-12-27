"use client";

import { CalendarDays } from "lucide-react";
import { type ChangeEvent, type ClipboardEvent, type KeyboardEvent, useId, useRef, useState } from "react";
import {
  cleanPart,
  DATE_PARTS,
  dateOfParts,
  isPartComplete,
  isSeparator,
  nextPart,
  PART_LENGTH,
  partsOfDate,
  previousPart,
  splitPastedDate,
} from "@/lib/date-input";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { DateParts, DatePart } from "@/types/dates.type";

// How far back the calendar's month and year menus go. Every date here (a
// read, a purchase) is in the past, so the calendar ends today.
const CALENDAR_FIRST_YEAR = 1900;

const PARTS: { part: DatePart; suffix: string; label: string; placeholder: string; width: string }[] = [
  { part: "day", suffix: "Day", label: "Day", placeholder: "DD", width: "w-12" },
  { part: "month", suffix: "Month", label: "Month", placeholder: "MM", width: "w-12" },
  { part: "year", suffix: "Year", label: "Year", placeholder: "YYYY", width: "w-15" },
];

// Day, Month and Year inputs that move forward as a date is typed: after a
// full part, after a separator, or after a single digit no two-digit value
// starts with. Backspace in an empty part goes back, and a pasted date fills
// all three. Tab works as usual, so a year alone can still be entered.
// Password managers (1Password, LastPass, Bitwarden) are told to leave these
// short number fields alone, since they can mistake them for card or
// one-time-code inputs. The calendar button (8.2g) fills all three parts at
// once; a month or year alone is still typed.
export function PartialDateField({
  name,
  legend,
  values,
  labelClassName,
  hidePartLabels = false,
  error,
}: Readonly<{
  name: string;
  legend: string;
  values?: Record<string, string | string[] | undefined>;
  labelClassName?: string;
  // Day, Month and Year are then only read by screen readers.
  hidePartLabels?: boolean;
  // Shown under the parts, which it marks as invalid.
  error?: string;
}>) {
  // Unique per form: the add page keeps several forms mounted at once.
  const uid = useId();
  const inputs = useRef<Partial<Record<DatePart, HTMLInputElement | null>>>({});
  // Each part's text before the latest change, to tell typing one more
  // character at the end apart from editing the middle or replacing a
  // selection.
  const previous = useRef<Partial<Record<DatePart, string>>>({});

  const [calendarOpen, setCalendarOpen] = useState(false);
  // The typed date, if it's a full one, so the calendar opens on it.
  const [picked, setPicked] = useState<Date | undefined>();

  // Fills the parts as a pasted date does; the inputs keep their own value.
  const fillParts = (parts: DateParts) => {
    for (const part of DATE_PARTS) {
      const input = inputs.current[part];
      if (input) input.value = parts[part] ?? "";
      previous.current[part] = parts[part] ?? "";
    }
  };

  const openCalendar = (open: boolean) => {
    if (open) {
      const typed = Object.fromEntries(DATE_PARTS.map((part) => [part, inputs.current[part]?.value ?? ""]));
      setPicked(dateOfParts(typed));
    }
    setCalendarOpen(open);
  };

  const pickDate = (date: Date | undefined) => {
    if (!date) return;
    fillParts(partsOfDate(date));
    setCalendarOpen(false);
  };

  const focusPart = (part: DatePart | undefined, select: boolean) => {
    const input = part && inputs.current[part];
    if (!input) return;
    input.focus();
    if (select) input.select();
    else input.setSelectionRange(input.value.length, input.value.length);
  };

  // An empty part changes nothing on Backspace, so this needs the key itself.
  const handleKeyDown = (part: DatePart) => (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && event.currentTarget.value === "" && part !== "day") {
      event.preventDefault();
      focusPart(previousPart(part), false);
    }
  };

  // Decided from the change itself rather than key presses, which phone
  // keyboards don't always report. Only a typed character moves on: the
  // browser's autofill and pastes have another input type.
  const handleChange = (part: DatePart) => (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const { inputType, data } = event.nativeEvent as InputEvent;
    const before = previous.current[part] ?? "";
    const cleaned = cleanPart(part, input.value);
    if (cleaned !== input.value) input.value = cleaned;
    previous.current[part] = cleaned;
    if (inputType !== "insertText" || part === "year") return;

    // In an empty part a separator does nothing: it usually follows a part
    // that already moved on by itself, as the "/" in "5/10/2021" does.
    if (isSeparator(data ?? "")) {
      if (cleaned) focusPart(nextPart(part), true);
      return;
    }
    const typedAtEnd =
      cleaned.length === before.length + 1 && cleaned.startsWith(before) && input.selectionStart === cleaned.length;
    if (typedAtEnd && isPartComplete(part, cleaned)) focusPart(nextPart(part), true);
  };

  // A whole date pasted into any part fills all three. Anything else is pasted
  // as typed, then cleaned to digits.
  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const parts = splitPastedDate(event.clipboardData.getData("text"));
    if (!parts) return;
    event.preventDefault();
    fillParts(parts);
    focusPart("year", false);
  };

  return (
    <FieldSet>
      <FieldLegend variant='label' className={labelClassName}>{legend}</FieldLegend>
      <div className='flex items-end gap-2'>
        {PARTS.map(({ part, suffix, label, placeholder, width }) => {
          const field = `${name}${suffix}`;
          const id = `${uid}-${field}`;
          const value = values?.[field];
          return (
            <Field key={id} className={width}>
              <FieldLabel htmlFor={id} className={hidePartLabels ? "sr-only" : "font-normal"}>
                {label}
              </FieldLabel>
              <Input
                ref={(input) => {
                  inputs.current[part] = input;
                  if (input && previous.current[part] === undefined) previous.current[part] = input.value;
                }}
                id={id}
                name={field}
                inputMode='numeric'
                autoComplete='off'
                data-1p-ignore
                data-lpignore='true'
                data-bwignore
                placeholder={placeholder}
                maxLength={PART_LENGTH[part]}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${uid}-error` : undefined}
                defaultValue={typeof value === "string" ? value : undefined}
                onKeyDown={handleKeyDown(part)}
                onChange={handleChange(part)}
                onPaste={handlePaste}
              />
            </Field>
          );
        })}
        <Popover open={calendarOpen} onOpenChange={openCalendar}>
          <PopoverTrigger
            render={
              <Button type='button' variant='outline' size='icon' className='size-8' aria-label={`Pick ${legend.toLowerCase()} from a calendar`} />
            }
          >
            <CalendarDays aria-hidden='true' />
          </PopoverTrigger>
          <PopoverContent align='end' className='w-auto p-0'>
            <Calendar
              mode='single'
              selected={picked}
              defaultMonth={picked}
              onSelect={pickDate}
              captionLayout='dropdown'
              startMonth={new Date(CALENDAR_FIRST_YEAR, 0)}
              endMonth={new Date()}
              disabled={{ after: new Date() }}
            />
          </PopoverContent>
        </Popover>
      </div>
      <FieldError id={`${uid}-error`}>{error}</FieldError>
    </FieldSet>
  );
}
