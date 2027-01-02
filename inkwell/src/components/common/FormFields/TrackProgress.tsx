"use client";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { useTimeFields } from "@/hooks/use-time-fields";
import { useToday } from "@/hooks/useToday";
import {
  markReadToday,
  trackProgress,
} from "@/server/journal/journal.controller";
import {
  isTime,
  measuresFor,
  percentAt,
  positionIn,
  shownPercent,
  startingMeasure,
  totalFor,
} from "@/server/journal/progress.rules";
import type { ProgressMeasure, TrackedBook } from "@/types/journal.type";
import type { ProgressText } from "@/types/ui.type";
import { cn } from "cn";
import { ChevronDown, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  type ComponentProps,
  type SubmitEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { useBooksContext } from "@/hooks/use-books-context";
import { useOfferRating } from "@/hooks/use-offer-rating";
import { localToday } from "@/lib/date-input";
import { prefersStill } from "@/lib/prefers-still";

const MEASURE_LABELS: Record<ProgressMeasure, string> = {
  PAGE: "Pages",
  PERCENT: "Percentage",
  TIME_LISTENED: "Time listened",
  TIME_LEFT: "Time remaining",
};

const ROW =
  "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t py-3";

// How the form unfolds and its arrow turns: a quick start that settles slowly.
// Reduced motion is handled for the whole app in globals.css.
const MOTION = "duration-400 ease-[cubic-bezier(0.32,0.72,0,1)]";

const hoursOf = (minutes?: number | null) =>
  minutes ? String(Math.floor(minutes / 60)) : "";
// Two digits, as in "2:05".
const twoDigits = (minutes: number | string) =>
  String(minutes).padStart(2, "0");
const minutesOf = (minutes?: number | null) =>
  minutes ? twoDigits(minutes % 60) : "";
const toMinutes = (hours: string, minutes: string) =>
  Number(hours) * 60 + Number(minutes);

// The position's fields by one measure; the book's length is kept as typed. Pages
// and times are blank at the start of a book, where all of it would be remaining.
function positionText(
  measure: ProgressMeasure,
  percent: number | null,
  total: number | null,
) {
  const blank = percent === null || (percent === 0 && measure !== "PERCENT");
  const position = blank ? undefined : positionIn(measure, percent, total);
  if (position === undefined) return { value: "", hours: "", minutes: "" };
  return {
    value: String(position),
    hours: String(Math.floor(position / 60)),
    minutes: twoDigits(position % 60),
  };
}

const typedTotal = (measure: ProgressMeasure, text: ProgressText) => {
  if (measure === "PERCENT") return null;
  return (
    (isTime(measure)
      ? toMinutes(text.audioHours, text.audioMinutes)
      : Number(text.totalPages)) || null
  );
};

// A number inside the progress box, which has the border for all of them.
const NumberInput = ({
  name,
  label,
  text,
  onType,
  disabled,
  className = "w-12 px-1",
  placeholder = "0",
  ...input
}: Readonly<{
  name: keyof ProgressText;
  label: string;
  text: ProgressText;
  onType: (name: keyof ProgressText, value: string) => void;
  disabled: boolean;
  className?: string;
  placeholder?: string;
}> &
  Pick<ComponentProps<"input">, "ref" | "onBlur" | "onKeyDown">) => (
  <Input
    name={name}
    aria-label={label}
    inputMode='numeric'
    autoComplete='off'
    data-1p-ignore
    data-lpignore='true'
    data-bwignore
    maxLength={name === "value" || name === "totalPages" ? 5 : 3}
    placeholder={placeholder}
    value={text[name]}
    disabled={disabled}
    onFocus={(event) => event.currentTarget.select()}
    {...input}
    onChange={(event) => onType(name, event.target.value)}
    className={cn(
      "h-7 shrink-0 border-0 bg-transparent text-center dark:bg-transparent",
      className,
    )}
  />
);

// Hours and minutes as "0:00", narrow enough for two of them and the select to
// share a line on a phone. Only 100 hours or more need a wider field.
const TimeInput = ({
  hours,
  minutes,
  labels,
  ...field
}: Readonly<{
  hours: keyof ProgressText;
  minutes: keyof ProgressText;
  labels: { hours: string; minutes: string };
  text: ProgressText;
  onType: (name: keyof ProgressText, value: string) => void;
  disabled: boolean;
}>) => {
  const hoursRef = useRef<HTMLInputElement>(null);
  const minutesRef = useRef<HTMLInputElement>(null);
  const { onHoursKeyDown, onMinutesKeyDown } = useTimeFields(hoursRef, minutesRef);
  return (
    <>
      <NumberInput
        ref={hoursRef}
        name={hours}
        label={labels.hours}
        className={cn(
          "px-0 text-right",
          field.text[hours].length > 2 ? "w-8" : "w-5",
        )}
        onKeyDown={onHoursKeyDown}
        {...field}
      />
      {/* Closer than the font's own spacing. */}
      <span className='-mx-0.5'>:</span>
      <NumberInput
        ref={minutesRef}
        name={minutes}
        label={labels.minutes}
        className='w-5 px-0 text-left'
        placeholder='00'
        // "2:5" could be read as 2:50.
        onBlur={() =>
          field.text[minutes].length === 1 &&
          field.onType(minutes, twoDigits(field.text[minutes]))
        }
        onKeyDown={onMinutesKeyDown}
        {...field}
      />
    </>
  );
};

// Where the reader is in a book (9a1), set as Fable does: "96 / 351" with a
// menu beside it for pages, percentage, time listened or time remaining, both
// numbers editable, and "Mark as finished". Switching the menu converts the
// number. Only the percentage is saved.
function ProgressForm({
  id,
  book,
  onSaved,
}: Readonly<{ id: string; book: TrackedBook; onSaved: () => void }>) {
  const uid = useId();
  const router = useRouter();
  const { refresh } = useBooksContext();
  const offerRating = useOfferRating();
  const [measure, setMeasure] = useState<ProgressMeasure>(() =>
    startingMeasure(book),
  );
  // Kept exact while switching, so pages → percentage → pages loses nothing.
  const [percent, setPercent] = useState(book.progress);
  const [text, setText] = useState<ProgressText>(() => {
    const lengths = {
      totalPages: book.pageCount ? String(book.pageCount) : "",
      audioHours: hoursOf(book.audioMinutes),
      audioMinutes: minutesOf(book.audioMinutes),
    };
    return {
      ...lengths,
      ...positionText(measure, book.progress, totalFor(measure, book)),
    };
  });
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const items = measuresFor(book.formats).map((value) => ({
    value,
    label: MEASURE_LABELS[value],
  }));

  const type = (name: keyof ProgressText, value: string) => {
    const next = { ...text, [name]: value };
    setText(next);
    const position = isTime(measure)
      ? toMinutes(next.hours, next.minutes)
      : Number(next.value);
    const empty = isTime(measure) ? !next.hours && !next.minutes : !next.value;
    const total = typedTotal(measure, next);
    if (empty) setPercent(null);
    else if (measure === "PERCENT" || total) {
      const typed = percentAt(measure, position, total);
      if (typed >= 0 && typed <= 100) setPercent(typed);
    }
  };

  const switchTo = (next: ProgressMeasure) => {
    setMeasure(next);
    setText({
      ...text,
      ...positionText(next, percent, typedTotal(next, text)),
    });
    setError(undefined);
  };

  // Not a form action: React resets those, which would lose what was typed
  // when the server rejects it.
  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData();
    for (const [name, value] of Object.entries(text)) formData.set(name, value);
    formData.set("measure", measure);
    formData.set("today", localToday());
    if (finished) formData.set("finished", "1");
    startTransition(async () => {
      const { error: problem, percent: saved, readId } = await trackProgress(
        book.id,
        formData,
      );
      if (saved === undefined) {
        setError(problem);
        return;
      }
      onSaved();
      router.refresh();
      // The shelves are kept in the app-wide context, and the book left Reading.
      if (finished) refresh();
      toast.add({
        description: finished
          ? "Moved to Finished."
          : `Progress saved: ${shownPercent(saved)}%.`,
      });
      if (finished && readId) offerRating({ id: readId, title: book.title, owned: book.formats });
    });
  };

  // It opens under the button, which on a phone can be off the screen.
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    form.current?.scrollIntoView?.({
      block: "nearest",
      behavior: prefersStill() ? "auto" : "smooth",
    });
  }, []);

  const field = { text, onType: type, disabled: finished };
  const kind = measure === "TIME_LEFT" ? "remaining" : "listened";
  return (
    <form
      ref={form}
      id={id}
      aria-label={`Track progress for ${book.title}`}
      onSubmit={handleSubmit}
      noValidate
      className='scroll-mb-28 md:scroll-mb-6'
    >
      <div className={ROW}>
        <span id={`${uid}-progress`} className='text-sm font-medium'>
          Progress
        </span>
        <div className='flex min-w-0 grow justify-end'>
          <fieldset
            aria-labelledby={`${uid}-progress`}
            className='flex h-9 shrink-0 items-center justify-center rounded-l-lg border px-2 text-sm'
          >
            {measure === "PERCENT" && (
              <>
                <NumberInput name='value' label='Percentage read' {...field} />%
              </>
            )}
            {measure === "PAGE" && (
              <>
                <NumberInput name='value' label="Page you're on" {...field} />/
                <NumberInput
                  name='totalPages'
                  label='Pages in the book'
                  {...field}
                />
              </>
            )}
            {isTime(measure) && (
              <>
                <TimeInput
                  hours='hours'
                  minutes='minutes'
                  labels={{
                    hours: `Hours ${kind}`,
                    minutes: `Minutes ${kind}`,
                  }}
                  {...field}
                />
                /
                <TimeInput
                  hours='audioHours'
                  minutes='audioMinutes'
                  labels={{
                    hours: "Audiobook's length, hours",
                    minutes: "Audiobook's length, minutes",
                  }}
                  {...field}
                />
              </>
            )}
          </fieldset>
          <Select
            items={items}
            value={measure}
            onValueChange={(value) => value && switchTo(value)}
          >
            <SelectTrigger
              aria-label='Track by'
              disabled={finished}
              className='min-w-0 rounded-l-none bg-muted data-[size=default]:h-9'
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {items.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className={ROW}>
        <label
          htmlFor={`${uid}-finished`}
          className='grow cursor-pointer text-sm font-medium'
        >
          Mark as finished
        </label>
        <Checkbox
          id={`${uid}-finished`}
          checked={finished}
          onCheckedChange={setFinished}
        />
      </div>
      <div className='flex flex-col gap-2 border-t pt-3'>
        {error && (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        )}
        <Button type='submit' disabled={isPending} className='w-full'>
          {isPending ? "Updating..." : "Update"}
        </Button>
      </div>
    </form>
  );
}

// The day's button for a book: "I read today" until the book has been read
// today, which records the day, and then "Track progress", which opens the form
// in place. A book already tracked in this read opens it at once. One button all along, so it keeps the focus as it changes. It and
// the form are given to `children` to lay out.
export function TrackProgress({
  book,
  children,
}: Readonly<{
  // Without one the button is disabled.
  book?: TrackedBook;
  children: (parts: {
    button: React.ReactNode;
    form: React.ReactNode;
  }) => React.ReactNode;
}>) {
  const formId = useId();
  const router = useRouter();
  const { refresh } = useBooksContext();
  const today = useToday();
  const readToday = book?.lastReadOn === today;
  // The book the form is open for. Picking another one closes it, and it stays
  // closed on coming back.
  const [openFor, setOpenFor] = useState<string | null>(null);
  const [picked, setPicked] = useState(book?.id);
  if (picked !== book?.id) {
    setPicked(book?.id);
    setOpenFor(null);
  }
  const open = readToday && openFor === book?.id;
  // The form's book, kept while the form folds away: another may be picked by then.
  const [shown, setShown] = useState(book);
  if (open && shown !== book) setShown(book);
  const [isMarking, startMarking] = useTransition();
  const toggle = useRef<HTMLButtonElement>(null);
  // Focus would fall to the page with the form's button, so it goes back here.
  const close = () => {
    toggle.current?.focus();
    setOpenFor(null);
  };

  const markRead = () => {
    // Ignored rather than disabled while saving, which would drop the focus.
    if (!book || isMarking) return;
    // It shows once the refreshed book says it was read today, unless another
    // was picked meanwhile.
    if (book.progress) setOpenFor(book.id);
    startMarking(async () => {
      const { error } = await markReadToday(book.id, localToday());
      if (error) {
        setOpenFor((current) => (current === book.id ? null : current));
        toast.add({ description: error, type: "error" });
        return;
      }
      router.refresh();
      // The shelves are kept in the app-wide context, and show when it started.
      refresh();
    });
  };

  const button = (
    <Button
      ref={toggle}
      type='button'
      variant={readToday ? "outline" : "default"}
      size='sm'
      disabled={!book}
      aria-expanded={readToday ? open : undefined}
      aria-controls={open ? formId : undefined}
      aria-busy={isMarking}
      className='min-w-37'
      onClick={
        readToday ? () => setOpenFor(open || !book ? null : book.id) : markRead
      }
    >
      {readToday ? (
        <>
          Track progress{" "}
          <ChevronDown
            aria-hidden
            className={cn("transition-transform", MOTION, open && "rotate-180")}
          />
        </>
      ) : (
        <>
          <Zap aria-hidden /> I read today
        </>
      )}
    </Button>
  );
  // Always there, so the space above the form unfolds with it instead of
  // appearing at once: the negative margins take back the parent's gap and the
  // room that keeps focus rings from being cut off.
  const form = (
    <Collapsible open={open} className='-mx-1 -mt-3 -mb-1'>
      <CollapsibleContent
        // Folding away, it can't be used anymore.
        inert={!open}
        className={cn(
          // Clipped rather than hidden, which scrolling to the form would scroll inside.
          "h-(--collapsible-panel-height) overflow-clip transition-[height,opacity] data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0",
          MOTION,
        )}
      >
        {shown && (
          <div className='px-1 pt-3 pb-1'>
            <ProgressForm key={shown.id} id={formId} book={shown} onSaved={close} />
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
  return children({ button, form });
}
