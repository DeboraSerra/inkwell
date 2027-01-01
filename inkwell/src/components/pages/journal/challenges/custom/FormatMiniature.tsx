import type { ChallengeFormat } from "@/generated/prisma/enums";
import { BINGO_SHAPES } from "@/lib/bingo-shapes";
import type { ReactNode } from "react";

const INKS = ["text-(--card-rule)", "text-(--stamp-3)", "text-(--stamp-1)"];

// The places of a grid, from its first corner.
const grid = (columns: number, rows: number) => Array.from({ length: columns * rows }, (_, index) => ({ index, column: index % columns, row: Math.floor(index / columns) }));

const Checklist = () =>
  grid(1, 7).map(({ index, row }) => (
    <g key={index} transform={`translate(7 ${8 + row * 10})`}>
      <rect width='5' height='5' rx='1' className='fill-none stroke-foreground' strokeWidth='0.8' />
      {index % 3 !== 2 && <path d='M0.8 2.4L2.4 4.2L5.8 -0.6' className='fill-none stroke-(--stamp-1)' strokeWidth='1.4' />}
      <path d={`M9 3H${[34, 28, 38, 24, 32, 36, 26][index]}`} className='stroke-muted-foreground' strokeWidth='1.4' />
      <path d='M0 7.5H46' className='stroke-(--card-rule)/40' strokeWidth='0.6' />
    </g>
  ));

const Photos = () =>
  grid(3, 4).map(({ index, column, row }) => (
    <g key={index} transform={`translate(${5 + column * 17.5} ${5 + row * 18.5}) rotate(${[-4, 3, -2, 4, -3][index % 5]} 7.5 7.5)`}>
      <rect width='15' height='15.5' className='fill-white stroke-border' strokeWidth='0.5' />
      <rect x='1.5' y='1.5' width='12' height='9' className={index % 3 === 1 ? "fill-muted" : `fill-current ${INKS[(index + row) % 3]}`} />
      <path d='M4 13H11' className='stroke-muted-foreground' strokeWidth='1' />
      <rect x='5' y='-1.2' width='5' height='2.4' className='fill-anzac-300' />
    </g>
  ));

const Stamps = () =>
  grid(3, 4).map(({ index, column, row }) => (
    <g key={index} transform={`translate(${5 + column * 17.5} ${5 + row * 18.5}) rotate(${[-9, 6, -4, 10, -7][index % 5]} 7.5 7.5)`} className={INKS[(index + row) % 3]}>
      <rect width='15' height='15' rx={index % 2 ? 7.5 : 1.5} className='fill-none stroke-current' strokeWidth='1.2' strokeDasharray={index % 4 === 3 ? "1.5 1.5" : undefined} />
      <path d='M4 6.5H11M5 9.5H10' className='stroke-current' strokeWidth='1' />
    </g>
  ));

const Tags = () =>
  grid(2, 5).map(({ index, column, row }) => (
    <g key={index} transform={`translate(${5 + column * 26} ${5 + row * 14.5})`} className={INKS[index % 3]}>
      <rect width='24' height='12' rx='1.5' className='fill-white stroke-current' strokeWidth='0.6' />
      <path d='M0 4V1.5A1.5 1.5 0 0 1 1.5 0H22.5A1.5 1.5 0 0 1 24 1.5V4Z' className='fill-current' />
      <path d='M6 8H18' className='stroke-muted-foreground' strokeWidth='1.2' />
    </g>
  ));

const Bingo = () => (
  <>
    <rect x='5' y='6' width='50' height='68' rx='2' className='fill-card' />
    <path d='M5 16V8A2 2 0 0 1 7 6H53A2 2 0 0 1 55 8V16Z' className='fill-big-stone-800' />
    {grid(5, 1).map(({ index }) => (
      <path key={index} d={`M${8 + index * 10} 11H${12 + index * 10}`} className='stroke-merino-100' strokeWidth='2' />
    ))}
    {[0, 4, 6, 7, 12, 13, 18, 20, 24].map((place) => (
      <path key={place} d={BINGO_SHAPES.HEART.path} transform={`translate(${6.4 + (place % 5) * 10} ${18.2 + Math.floor(place / 5) * 11.6}) scale(0.3)`} className='fill-anzac-400' />
    ))}
    <path d='M15 16V74M25 16V74M35 16V74M45 16V74M5 27.6H55M5 39.2H55M5 50.8H55M5 62.4H55' className='stroke-border' strokeWidth='0.6' />
    <rect x='5' y='6' width='50' height='68' rx='2' className='fill-none stroke-border' strokeWidth='0.6' />
  </>
);

const DRAWINGS: Readonly<Record<ChallengeFormat, () => ReactNode>> = { CHECKLIST: Checklist, PHOTOS: Photos, STAMPS: Stamps, TAGS: Tags, BINGO: Bingo };

// A page of the notebook with a challenge in this format, drawn small to choose it by.
export const FormatMiniature = ({ format }: Readonly<{ format: ChallengeFormat }>) => {
  const Drawing = DRAWINGS[format];
  return (
    <svg aria-hidden viewBox='0 0 60 80' strokeLinecap='round' className='notebook block w-full bg-background'>
      <Drawing />
    </svg>
  );
};
