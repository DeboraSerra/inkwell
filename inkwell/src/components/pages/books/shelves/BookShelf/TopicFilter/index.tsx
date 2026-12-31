"use client";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { LENGTH_LABELS } from "@/lib/length-labels";
import { LANGUAGE_NAMES } from "@/server/books/language.rules";
import { rememberTopicScope } from "@/server/library/library.controller";
import {
  onlyInUse,
  tropesForGenres,
  shownTropes as tropesToShow,
} from "@/server/library/topic-filter.rules";
import { BOOK_LENGTHS } from "@/server/library/shelf-filters";
import type { BookLength, FinishedYear, ShelfFilters, TopicLists, TopicNames } from "@/types/shelf.type";
import { Funnel } from "lucide-react";
import { useState } from "react";
import { FilterChip, FilterList, FilterSection } from "./FilterList";

const toggled = <T extends string>(list: T[], name: T) =>
  list.includes(name) ? list.filter((item) => item !== name) : [...list, name];

// Lengths, languages, genres and tropes, and the year on Finished, as toggle chips in a popover. A book matches any
// chip ticked in each section; ticking genres narrows the tropes to theirs. A popover rather than a menu, since its
// content is buttons, not menu items.
export function TopicFilter({
  topics,
  libraryTopics,
  onlyMine: initialOnlyMine,
  genres,
  tropes,
  years,
  year,
  lengths,
  onlyPages = false,
  libraryLanguages,
  languages,
  onChange,
  onYearChange,
  onDetailsChange,
  onClear,
}: Readonly<{
  topics: TopicLists;
  // The names in use in the reader's library, and whether to list only those.
  libraryTopics: TopicNames;
  onlyMine: boolean;
  genres: string[];
  tropes: string[];
  // The years to pick one from; none but on Finished.
  years: FinishedYear[];
  year?: FinishedYear;
  lengths: BookLength[];
  onlyPages?: boolean;
  // The languages in the reader's library.
  libraryLanguages: string[];
  languages: string[];
  onChange: (genres: string[], tropes: string[]) => void;
  onYearChange: (year?: FinishedYear) => void;
  onDetailsChange: (change: Partial<Pick<ShelfFilters, "lengths" | "onlyPages" | "languages">>) => void;
  onClear: () => void;
}>) {
  const count = genres.length + tropes.length + lengths.length + languages.length + (year ? 1 : 0);
  // As with the year below: what's ticked stays listed.
  const shownLanguages = [...languages.filter((language) => !libraryLanguages.includes(language)), ...libraryLanguages];
  // The year picked stays listed when its last book leaves it, so it can be unticked.
  const shownYears = year && !years.includes(year) ? [year, ...years] : years;
  const [onlyMine, setOnlyMine] = useState(initialOnlyMine);
  // What's ticked is always listed, so it can be unticked whatever the switch.
  const listed = onlyMine
    ? onlyInUse(topics, {
        genres: [...libraryTopics.genres, ...genres],
        tropes: [...libraryTopics.tropes, ...tropes],
      })
    : topics;
  const shownTropes = tropesToShow(listed, genres, tropes);
  const switchScope = (checked: boolean) => {
    setOnlyMine(checked);
    // Only a preference: if saving fails, the switch still works on this visit.
    rememberTopicScope(checked).catch(() => undefined);
  };
  // Unticking a genre drops the ticked tropes no remaining genre has.
  const toggleGenre = (genre: string) => {
    const next = toggled(genres, genre);
    onChange(next, tropesForGenres(topics, next, tropes));
  };

  return (
    <div className='flex items-center gap-1'>
      {count > 0 && (
        <Button variant='ghost' size='sm' onClick={onClear}>
          Clear filters
        </Button>
      )}
      <Popover>
        <PopoverTrigger
          render={
            <Button
              variant='ghost'
              size='icon'
              className='relative'
              aria-label={
                count ? `Filter books, ${count} selected` : "Filter books"
              }
            />
          }
        >
          <Funnel />
          {count > 0 && (
            <span
              aria-hidden='true'
              className='absolute top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-chip-selected text-[10px] font-medium text-chip-selected-foreground'
            >
              {count}
            </span>
          )}
        </PopoverTrigger>
        <PopoverContent
          align='end'
          aria-label='Filter books'
          className='w-fit max-w-[calc(85vw-2rem)] md:max-w-[calc(50vw-2rem)] lg:max-w-[calc(40vw-2rem)] max-h-[min(25rem,70vh)] overflow-y-auto'
        >
          <Field orientation='horizontal' className='w-auto p-2 ml-auto'>
            <Switch
              id='topic-scope'
              checked={onlyMine}
              onCheckedChange={switchScope}
              size="sm"
            />
            <FieldLabel htmlFor='topic-scope' className='font-normal text-xs'>
              Only genres in my books
            </FieldLabel>
          </Field>
          {shownYears.length > 0 && (
            <FilterSection name='Year'>
              <FilterList label='Years finished'>
                {shownYears.map((it) => (
                  // One at a time: ticking another replaces it.
                  <FilterChip
                    key={it}
                    selected={it === year}
                    onToggle={() => onYearChange(it === year ? undefined : it)}
                  >
                    {it === "none" ? "No date" : it}
                  </FilterChip>
                ))}
              </FilterList>
            </FilterSection>
          )}
          <FilterSection name='Length'>
            <div className='flex flex-col gap-2'>
              <FilterList label='Lengths'>
                {BOOK_LENGTHS.map((length) => (
                  <FilterChip
                    key={length}
                    selected={lengths.includes(length)}
                    onToggle={() => onDetailsChange({ lengths: toggled(lengths, length) })}
                  >
                    {length === "none" ? "No pages" : LENGTH_LABELS[length]}
                  </FilterChip>
                ))}
              </FilterList>
              <Field orientation='horizontal' className='w-auto'>
                <Switch
                  id='length-only-pages'
                  checked={onlyPages}
                  onCheckedChange={(checked) => onDetailsChange({ onlyPages: checked || undefined })}
                  size='sm'
                />
                <FieldLabel htmlFor='length-only-pages' className='font-normal text-xs'>
                  Only by page count, without the AI’s guesses
                </FieldLabel>
              </Field>
            </div>
          </FilterSection>
          {shownLanguages.length > 0 && (
            <FilterSection name='Language'>
              <FilterList label='Languages'>
                {shownLanguages.map((language) => (
                  <FilterChip
                    key={language}
                    selected={languages.includes(language)}
                    onToggle={() => onDetailsChange({ languages: toggled(languages, language) })}
                  >
                    {language === "none" ? "No language" : (LANGUAGE_NAMES.get(language) ?? language)}
                  </FilterChip>
                ))}
              </FilterList>
            </FilterSection>
          )}
          <FilterSection name='Genre'>
            <FilterList label='Genres'>
              {listed.genres.map((genre) => (
                <FilterChip
                  key={genre}
                  selected={genres.includes(genre)}
                  onToggle={() => toggleGenre(genre)}
                >
                  {genre}
                </FilterChip>
              ))}
            </FilterList>
          </FilterSection>
          <FilterSection name='Trope'>
            {shownTropes.length > 0 ? (
              <FilterList label='Tropes'>
                {shownTropes.map(({ name }) => (
                  <FilterChip
                    key={name}
                    selected={tropes.includes(name)}
                    onToggle={() => onChange(genres, toggled(tropes, name))}
                  >
                    {name}
                  </FilterChip>
                ))}
              </FilterList>
            ) : (
              <p className='text-xs text-muted-foreground sm:pt-1'>
                {genres.length > 0
                  ? "No tropes for these genres."
                  : "No genre selected"}
              </p>
            )}
          </FilterSection>
        </PopoverContent>
      </Popover>
    </div>
  );
}
