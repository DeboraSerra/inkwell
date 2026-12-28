import { cn } from "cn";
import { useId } from "react";

// Five-pointed, around 0,0.
const STAR = "M0-3 .9-.9 3-.7 1.3.7 1.9 3 0 1.7-1.9 3-1.3.7-3-.7-.9-.9z";

// A strip of tape with the night sky on it, stuck down the outer side of a page
// like the one in the user's journal. Drawn for the app, and only decoration.
export const Tape = ({ isLeft }: Readonly<{ isLeft: boolean }>) => {
  const id = useId();
  return (
    <div
      aria-hidden
      className={cn(
        "absolute inset-y-0 right-0 w-7 overflow-hidden bg-linear-to-r from-[#d99a2b] via-[#dc6a2f] to-[#c93a33] shadow-sm @4xl:w-8",
        isLeft && "@4xl:right-auto @4xl:left-0 @4xl:bg-linear-to-l",
      )}
    >
      <svg aria-hidden className='absolute inset-y-0 left-1/2 h-full w-7 -translate-x-1/2'>
        <defs>
          <pattern id={id} width='28' height='224' patternUnits='userSpaceOnUse'>
            <g fill='none' stroke='#5b3a12' strokeWidth='1.1' strokeLinecap='round' strokeLinejoin='round'>
              {/* A ringed planet, a satellite, a sun and a comet in dark ink… */}
              <g transform='translate(14 22) rotate(-24)'>
                <circle r='6' />
                <path d='M-5.6-2Q0 0 5.6-2M-5.8 1.6Q0 3.6 5.8 1.6' />
                <ellipse rx='10.5' ry='2.8' />
              </g>
              <g transform='translate(13 78) rotate(40)'>
                <path d='M-2.5-3.5h5v7h-5zM-10-2.5h5.5v5H-10zM4.5-2.5H10v5H4.5zM-4.5 0h2M2.5 0h2M-7.2-2.5v5M7.2-2.5v5M0-3.5V-6' />
              </g>
              <g transform='translate(15 134)'>
                <circle r='4' />
                <path d='M0-6.5V-9M0 6.5V9M-6.5 0H-9M6.5 0H9M-4.6-4.6-6.4-6.4M4.6-4.6 6.4-6.4M-4.6 4.6-6.4 6.4M4.6 4.6 6.4 6.4' />
              </g>
              <g transform='translate(16 188)'>
                <circle r='4.5' />
                <path d='M-4.2 2-9 10M-1 4.8-4 12M2.5 4 .5 9M-1.5-1h.1M1.5 1.5h.1' />
              </g>
            </g>
            <g fill='#ffe08a'>
              {/* …with a moon, a full planet and stars in gold. */}
              <path d='M17 46a6.5 6.5 0 1 0 5 9.5A6 6 0 0 1 17 46z' />
              <circle cx='13' cy='106' r='5.5' />
              <path d='M8.5 104.5q4.5 1.8 9 0M8.5 108q4.5 1.8 9 0' fill='none' stroke='#c9652c' />
              {[[5, 6], [23, 38, 0.7], [6, 62, 0.7], [23, 64], [5, 92], [23, 94, 0.7], [23, 116], [5, 122, 0.7], [6, 152], [22, 160], [12, 168, 0.7], [24, 176, 0.7], [6, 208, 0.7], [23, 212]].map(([x, y, size = 1]) => (
                <path key={`${x} ${y}`} d={STAR} transform={`translate(${x} ${y}) scale(${size})`} />
              ))}
            </g>
          </pattern>
        </defs>
        <rect width='100%' height='100%' fill={`url(#${id})`} />
      </svg>
    </div>
  );
};
