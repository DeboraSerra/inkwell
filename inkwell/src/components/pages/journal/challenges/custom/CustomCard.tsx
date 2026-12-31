import type { Challenge, SquarePopupContent } from "@/types/challenges.type";
import { AuthorsCard } from "../authors/AuthorsCard";
import { PlayedBingo } from "../bingo/PlayedBingo";
import { GenresCard } from "../genres/GenresCard";
import { TropesCard } from "../tropes/TropesCard";
import { Checklist } from "./Checklist";
import { PromptInfo } from "./PromptInfo";

// What the reader wrote, in the format they chose: a checklist, or another challenge's card.
export const CustomCard = ({ challenge, isPast }: Readonly<{ challenge: Challenge; isPast?: boolean }>) => {
  const info: SquarePopupContent = (square, close) => <PromptInfo challengeId={challenge.id} square={square} isPast={isPast} onDone={close} />;
  const card = { challenge, isPast, info };
  switch (challenge.format) {
    case "PHOTOS":
      return <TropesCard {...card} />;
    case "STAMPS":
      return <GenresCard {...card} />;
    case "TAGS":
      return <AuthorsCard {...card} greeting='Hello, this one is' />;
    case "BINGO":
      return <PlayedBingo {...card} className='h-[calc(26.25rem+var(--page-extra))] @4xl:h-[calc(28rem+var(--page-extra))]' />;
    default:
      return <Checklist {...card} />;
  }
};
