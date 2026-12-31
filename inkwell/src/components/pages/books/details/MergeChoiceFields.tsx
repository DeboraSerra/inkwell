"use client";

import { BookCover } from "@/components/common/BookCover";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { editionLabel } from "@/lib/edition-label";
import { formatAudioLength } from "@/server/library/audio-length.rules";
import type { MergeBook, MergeDetail, MergeDetails, MergePreview, MergeSide } from "@/types/library.type";
import { type ReactNode, useId } from "react";

const SIDES: MergeSide[] = ["this", "other"];

const LABELS: Record<MergeDetail, string> = {
  coverUrl: "Cover",
  authors: "Authors",
  pageCount: "Pages",
  audioMinutes: "Audiobook length",
  genre: "Genre",
  trope: "Trope",
  tags: "Tags",
};

function shown(detail: MergeDetail, book: MergeBook): ReactNode {
  if (detail === "coverUrl") {
    return (
      <>
        <BookCover src={book.coverUrl} className='h-24 w-16' width={64} height={96} />
        <span className='sr-only'>The cover of {book.title}</span>
      </>
    );
  }
  if (detail === "audioMinutes") return book.audioMinutes && formatAudioLength(book.audioMinutes);
  const value: Omit<MergeDetails, "coverUrl" | "audioMinutes">[typeof detail] = book[detail];
  return Array.isArray(value) ? value.join(", ") : value;
}

// One thing only one of the two books can give, this page's on the left.
function SideChoice({
  legend,
  side,
  onChange,
  children,
}: Readonly<{ legend: string; side: MergeSide; onChange: (side: MergeSide) => void; children: (side: MergeSide) => ReactNode }>) {
  const uid = useId();
  return (
    <FieldSet className='gap-1 border-t pt-3'>
      <FieldLegend variant='label' id={`${uid}-legend`}>
        {legend}
      </FieldLegend>
      <RadioGroup
        aria-labelledby={`${uid}-legend`}
        value={side}
        onValueChange={(value) => onChange(value as MergeSide)}
        className='grid-cols-2 gap-4'
      >
        {SIDES.map((option) => (
          <div key={option} className='flex min-w-0 items-start gap-2 text-sm'>
            <RadioGroupItem id={`${uid}-${option}`} value={option} className='mt-0.5' />
            <label htmlFor={`${uid}-${option}`} className='min-w-0 grow cursor-pointer wrap-anywhere'>
              {children(option)}
            </label>
          </div>
        ))}
      </RadioGroup>
    </FieldSet>
  );
}

// The main edition, and every detail the two books don't agree on (F19).
export function MergeChoiceFields({
  preview: { books, asked },
  main,
  sideOf,
  onMain,
  onDetail,
}: Readonly<{
  preview: MergePreview;
  main: MergeSide;
  sideOf: (detail: MergeDetail) => MergeSide;
  onMain: (side: MergeSide) => void;
  onDetail: (detail: MergeDetail, side: MergeSide) => void;
}>) {
  return (
    <>
      <SideChoice legend='Main edition, whose title is shown' side={main} onChange={onMain}>
        {(side) => (
          <>
            <span className='block font-semibold'>{books[side].title}</span>
            {books[side].subtitle && <span className='block'>{books[side].subtitle}</span>}
            <span className='block text-muted-foreground'>{editionLabel(books[side])}</span>
          </>
        )}
      </SideChoice>
      {asked.map((detail) => (
        <SideChoice key={detail} legend={LABELS[detail]} side={sideOf(detail)} onChange={(side) => onDetail(detail, side)}>
          {(side) => shown(detail, books[side])}
        </SideChoice>
      ))}
    </>
  );
}
