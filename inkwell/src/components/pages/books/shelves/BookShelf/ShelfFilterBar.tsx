"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { BookFormat, ReadingStatus } from "@/generated/prisma/enums";
import type { FinishedYear, ShelfFilters, TopicLists, TopicNames } from "@/types/shelf.type";
import { X } from "lucide-react";
import {
  type ChangeEvent,
  type SubmitEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useBooksContext } from "@/hooks/use-books-context";
import { FORMAT_LABELS } from "@/lib/formats";
import { ShelfOrderControls } from "./ShelfOrderControls";
import { TopicFilter } from "./TopicFilter";

// How long typing has to pause before the search runs.
const SEARCH_DELAY_MS = 500;

export function ShelfFilterBar({
  filters,
  topics,
  libraryTopics,
  finishedYears,
  libraryLanguages,
  onlyMyTopics,
}: Readonly<{
  filters: ShelfFilters;
  topics: TopicLists;
  libraryTopics: TopicNames;
  finishedYears: FinishedYear[];
  libraryLanguages: string[];
  onlyMyTopics: boolean;
}>) {
  const { showShelf } = useBooksContext();
  const { formats, genres, tropes, year, search } = filters;
  const [text, setText] = useState(search);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The search this box last asked for, so its own navigation doesn't reset
  // what's being typed meanwhile.
  const requested = useRef(search);

  // Back on the first page, with what's typed but not searched yet.
  const change = (next: Partial<ShelfFilters>) => {
    requested.current = text.trim();
    showShelf({ ...filters, ...next, search: requested.current, page: 1 });
  };

  const toggleFormat = (format: BookFormat, checked: boolean) =>
    change({ formats: checked ? [...formats, format] : formats.filter((item) => item !== format) });

  const clearTopics = () =>
    change({ genres: [], tropes: [], year: undefined, lengths: [], onlyPages: undefined, languages: [] });

  // A search changed from outside (a tag on a card, clearing the filters) shows in the box.
  useEffect(() => {
    if (search !== requested.current) {
      requested.current = search;
      setText(search);
    }
  }, [search]);

  // A pending search runs on the shelf and filters showing when it fires, not
  // the ones it was typed on.
  const current = useRef(filters);
  useEffect(() => {
    current.current = filters;
  }, [filters]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const runSearch = (value: string) => {
    clearTimeout(timer.current);
    const next = value.trim();
    if (next === requested.current) return;
    requested.current = next;
    showShelf({ ...current.current, search: next, page: 1 });
  };

  // Emptying the box in any way (its ✕, Escape, deleting the text) shows the
  // whole shelf at once. Not the "search" event, which Firefox doesn't fire.
  const changeText = (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.currentTarget;
    setText(value);
    clearTimeout(timer.current);
    if (value.trim())
      timer.current = setTimeout(() => runSearch(value), SEARCH_DELAY_MS);
    else runSearch("");
  };

  const input = useRef<HTMLInputElement>(null);
  const clearSearch = () => {
    setText("");
    runSearch("");
    input.current?.focus();
  };

  // Enter searches without waiting. The search lives in BooksContext, not the
  // URL, so the form never submits.
  const submitSearch = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    runSearch(text);
  };

  return (
    <div className='flex flex-col gap-3'>
      <search>
        <form onSubmit={submitSearch} className='flex gap-2 sm:w-80'>
          {/* Its own ✕, since mobile browsers don't show the native one; the
              native one is hidden so desktop doesn't show two. */}
          <InputGroup>
            <InputGroupInput
              ref={input}
              type='search'
              aria-label='Search by title, author, genre, trope or tag'
              placeholder='Search by title, author, genre or tag'
              value={text}
              onChange={changeText}
              className='[&::-webkit-search-cancel-button]:appearance-none'
            />
            {text && (
              <InputGroupAddon align='inline-end'>
                <InputGroupButton size='icon-xs' aria-label='Clear the search' onClick={clearSearch}>
                  <X />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        </form>
      </search>

      <div className='flex flex-col md:flex-row justify-between md:items-center'>
        <fieldset className='flex flex-wrap gap-x-4 gap-y-2'>
          <legend className='sr-only'>Owned formats</legend>
          {Object.values(BookFormat).map((format) => (
            <Field key={format} orientation='horizontal' className='w-auto'>
              <Checkbox
                id={`filter-${format as string}`}
                checked={formats.includes(format)}
                onCheckedChange={(checked) => toggleFormat(format, checked)}
              />
              <FieldLabel
                htmlFor={`filter-${format as string}`}
                className='font-normal'
              >
                {FORMAT_LABELS[format].title}
              </FieldLabel>
            </Field>
          ))}
        </fieldset>
        <div className='flex gap-1 items-center self-end md:self-auto'>
          <TopicFilter
            topics={topics}
            libraryTopics={libraryTopics}
            onlyMine={onlyMyTopics}
            genres={genres}
            tropes={tropes}
            years={filters.status === ReadingStatus.FINISHED ? finishedYears : []}
            year={year}
            lengths={filters.lengths}
            onlyPages={filters.onlyPages}
            libraryLanguages={libraryLanguages}
            languages={filters.languages}
            onChange={(nextGenres, nextTropes) => change({ genres: nextGenres, tropes: nextTropes })}
            onYearChange={(next) => change({ year: next })}
            onDetailsChange={change}
            onClear={clearTopics}
          />
          <ShelfOrderControls />
        </div>
      </div>
    </div>
  );
}
