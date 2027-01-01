"use client";

import { Frame } from "@/components/common/Frame";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { journalPath } from "@/lib/journal-pages";
import type { OpenChallenge } from "@/types/challenges.type";
import Link from "next/link";
import { useState } from "react";
import { ChallengeProgress } from "./ChallengeProgress";

// One challenge at a time, each in its tab. They can be many, so the tabs take as many
// rows as they need, or are swiped on a phone.
export function ChallengeTabs({
  title,
  year,
  challenges,
  isInJournal,
  className,
}: Readonly<{
  title: string;
  year: number;
  challenges: OpenChallenge[];
  // Whether the journal has the challenges, so there's a page to open.
  isInJournal: boolean;
  className?: string;
}>) {
  const [picked, setPicked] = useState(challenges[0].id);
  // The one picked can be filled, or removed, while the page is open.
  const shown = challenges.find(({ id }) => id === picked) ?? challenges[0];
  return (
    <Tabs value={shown.id} onValueChange={setPicked} className={className}>
      <Frame
        title={title}
        action={
          isInJournal && (
            <Link
              href={journalPath(year, "challenges", shown.page)}
              prefetch={false}
              className='rounded-sm text-end text-sm underline md:no-underline md:hover:underline underline-offset-4 hover:text-foreground focus-ring'
            >
              Open journal<span className='sr-only'>: {shown.name}</span>
            </Link>
          )
        }
      >
        <TabsList
          aria-label='Challenge shown'
          variant='pill'
          className='max-w-full justify-start gap-1 overflow-x-auto overflow-y-hidden scrollbar-none fade-ends group-data-horizontal/tabs:h-auto @xl:flex-wrap @xl:rounded-2xl'
        >
          {challenges.map(({ id, name }) => (
            <TabsTrigger
              key={id}
              value={id}
              className='h-auto min-h-7 shrink-0 px-2.5 text-foreground/80 focus-visible:ring-inset @xl:max-w-full @xl:shrink @xl:text-start @xl:wrap-anywhere @xl:whitespace-normal'
            >
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
        {challenges.map((challenge) => (
          <TabsContent
            key={challenge.id}
            value={challenge.id}
            className='rounded-md focus-ring'
          >
            <ChallengeProgress year={year} challenge={challenge} />
          </TabsContent>
        ))}
      </Frame>
    </Tabs>
  );
}
