import { AuthorTracker } from "@/components/pages/journal/authors/AuthorTracker";
import { BooktrisPage } from "@/components/pages/journal/booktris/BooktrisPage";
import { BingoChallenge } from "@/components/pages/journal/challenges/bingo/BingoChallenge";
import { GenresChallenge } from "@/components/pages/journal/challenges/genres/GenresChallenge";
import { Contents } from "@/components/pages/journal/Contents";
import { MonthFavorites } from "@/components/pages/journal/favorites/MonthFavorites";
import { Graveyard } from "@/components/pages/journal/graveyard/Graveyard";
import { MatrixPage } from "@/components/pages/journal/matrix/MatrixPage";
import { MosaicKey } from "@/components/pages/journal/mosaic/MosaicKey";
import { MosaicPage } from "@/components/pages/journal/mosaic/MosaicPage";
import { Notebook } from "@/components/pages/journal/Notebook";
import { ReadingTracker } from "@/components/pages/journal/reading/ReadingTracker";
import { exampleJournal, examplePages } from "@/lib/example-journal";
import type { OpenNotebook } from "@/types/journal.type";
import { type ReactNode, useMemo, useState } from "react";
import { AboutInkwell, WhyInkwell } from "./AboutPages";

// Every page of the made-up year, as the app draws a reader's. It's a year that is over, so
// nothing in it can be changed, as for any reader's.
function openExample(year: number): Omit<OpenNotebook, "path"> {
  const pages = examplePages(year);
  const { dailyGoal, yearGoal, readingDays, authors, mosaic, bingo, genres, favorites, matrix, graves } = exampleJournal(year);
  const finished = mosaic.squares.length;
  const written = {
    "": <Contents pages={pages} />,
    about: <AboutInkwell />,
    "about 2": <WhyInkwell />,
    "reading-tracker": <ReadingTracker year={year} days={readingDays} goal={dailyGoal} />,
    authors: <AuthorTracker year={year} current={year + 1} rows={authors} />,
    mosaic: <MosaicKey genres={mosaic.genres} />,
    "mosaic 2": <MosaicPage year={year} squares={mosaic.squares} finished={finished} goal={yearGoal} />,
    booktris: <BooktrisPage year={year} mosaic={mosaic} />,
    genres: <GenresChallenge year={year} challenge={genres} isPast />,
    bingo: <BingoChallenge year={year} challenge={bingo} isPast />,
    favorites: <MonthFavorites year={year} favorites={favorites} matrix={matrix} />,
    matrix: <MatrixPage year={year} matrix={matrix} isPast />,
    graveyard: <Graveyard year={year} graves={graves} />,
  };
  const byPage: Readonly<Record<string, ReactNode>> = written;
  const contents = Object.fromEntries(
    pages.filter(({ isCover }) => !isCover).map(({ section, number, path }) => [path, byPage[`${section?.slug ?? ""}${number > 1 ? ` ${number}` : ""}`]]),
  );
  return { year, pages, contents, isWide: false, isExample: true };
}

// The real notebook with the example in it, open on a page of it, and turning to another
// when `path` changes.
export const ExampleNotebook = ({ path }: Readonly<{ path: string }>) => {
  const [example] = useState(() => openExample(new Date().getFullYear() - 1));
  const notebook = useMemo(() => ({ ...example, path }), [example, path]);
  return <Notebook notebook={notebook} />;
};
