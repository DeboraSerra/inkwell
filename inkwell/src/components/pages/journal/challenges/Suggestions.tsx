import { BookCover } from "@/components/common/BookCover";
import { loadSuggestions } from "@/server/challenges/challenge.controller";
import type { SuggestionsResult } from "@/types/challenges.type";
import Link from "next/link";
import { useEffect, useState } from "react";

// Books of the TBR that would fill an empty letter, others each time it's opened.
export const Suggestions = ({ challengeId, place, asks }: Readonly<{ challengeId: string; place: number; asks: string }>) => {
  const [result, setResult] = useState<SuggestionsResult>();
  useEffect(() => {
    let isGone = false;
    const load = async () => {
      const loaded = await loadSuggestions(challengeId, place).catch(() => ({ error: "Your TBR couldn't be read. Try again." }));
      if (!isGone) setResult(loaded);
    };
    void load();
    return () => {
      isGone = true;
    };
  }, [challengeId, place]);

  const { suggestions = [], error } = result ?? {};
  const message = result ? (error ?? `Nothing in your TBR starts with ${asks}.`) : "Looking in your TBR…";
  return (
    <div aria-live='polite' className='flex flex-col gap-1'>
      {suggestions.length > 0 ? (
        <>
          <p className='text-muted-foreground'>From your TBR</p>
          <ul className='flex flex-col gap-0.5'>
            {suggestions.map(({ id, title, authors, coverUrl }) => (
              <li key={id}>
                <Link href={`/books/${id}`} className='flex items-center gap-2 rounded-sm p-0.5 wrap-anywhere hover:bg-muted focus-ring focus-visible:ring-inset'>
                  <BookCover src={coverUrl} className='h-10.5 w-7' width={28} height={42} />
                  <span className='min-w-0'>
                    <span className='line-clamp-2 leading-tight font-medium'>{title}</span>{" "}
                    {authors.length > 0 && <span className='line-clamp-1 text-xs text-muted-foreground'>{authors.join("; ")}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className='text-muted-foreground'>{message}</p>
      )}
    </div>
  );
};
