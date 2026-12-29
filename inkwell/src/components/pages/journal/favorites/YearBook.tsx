import { hasWinner } from "@/lib/matrix-pairs";
import { journalPath } from "@/lib/journal-pages";
import { matrixPairs } from "@/server/matrix/matrix.rules";
import type { Matrix } from "@/types/matrix.type";
import Link from "next/link";

const textOf = (matrix: Matrix, year: number, today: string) => {
  if (hasWinner(matrix, year, today)) return `Book of the year: ${matrix.books.find(({ month }) => month === matrix.places[0].month)?.book.title}`;
  const left = matrixPairs(matrix.books.map(({ month }) => month)).length - matrix.choices.length;
  if (left > 0) return `${left} ${left === 1 ? "pair" : "pairs"} left on the matrix`;
  return "See the matrix";
};

// Under the months (11h7): the book of the year, or what's left to choose before there is
// one, with a link to the matrix, which decides it.
export const YearBook = ({ year, matrix, today }: Readonly<{ year: number; matrix: Matrix; today: string }>) =>
  matrix.books.length > 1 && (
    <p className='-mt-2 flex justify-center text-lg leading-6 @4xl:mt-0 @4xl:text-xl @4xl:leading-7'>
      <Link href={journalPath(year, "matrix")} className='min-w-0 truncate rounded-sm px-1 underline underline-offset-3 focus-ring focus-visible:ring-inset'>
        {textOf(matrix, year, today)}
      </Link>
    </p>
  );
