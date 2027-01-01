import { TapTooltip } from "@/components/common/TapTooltip";
import { bandColor, mosaicKey } from "@/lib/mosaic-key";
import { cn } from "cn";
import { useId } from "react";

// The numbered square's triangles, in the key's order: each is half of the square,
// cut to its shape, with its number in the middle. `side` is where its tooltip goes:
// on a phone there's no room to the left.
const TRIANGLES = [
  {
    name: "Month",
    side: "top",
    shape: "inset-y-0 left-0 w-1/2 [clip-path:polygon(0_0,100%_50%,0_100%)]",
    number: "top-1/2 left-[38%]",
  },
  {
    name: "Days",
    side: "top",
    shape: "inset-x-0 top-0 h-1/2 [clip-path:polygon(0_0,100%_0,50%_100%)]",
    number: "top-[38%] left-1/2",
  },
  {
    name: "Pages",
    side: "right",
    shape:
      "inset-y-0 right-0 w-1/2 [clip-path:polygon(100%_0,100%_100%,0_50%)]",
    number: "top-1/2 left-[62%]",
  },
  {
    name: "Genre",
    side: "bottom",
    shape:
      "inset-x-0 bottom-0 h-1/2 [clip-path:polygon(50%_0,100%_100%,0_100%)]",
    number: "top-[62%] left-1/2",
  },
] as const;

const LINE = "flex h-(--line) items-center gap-2 whitespace-nowrap @4xl:gap-3";

const Swatch = ({ color }: Readonly<{ color: string }>) => (
  <span
    aria-hidden
    style={{ backgroundColor: color }}
    className='size-[round(calc(var(--line)*0.8),1px)] shrink-0 border border-foreground'
  />
);

// What the mosaic's colors mean (11f2): a square with its triangles numbered, which
// say what they are on hover, focus or a tap, then the colors of each. The genres are those most of the reader's own books have.
export const MosaicKey = ({ genres }: Readonly<{ genres: string[] }>) => {
  const id = useId();
  return (
    <div className='key-line pt-5.5 text-base leading-none @max-xs:text-sm @max-xs:leading-none @4xl:pt-0 @4xl:text-lg @4xl:leading-none'>
      {/* Left of the page's title, placed on the paper itself, so it takes no room.
          Clear of the year, which is on the left of a left page. */}
      <div className='absolute top-3 left-8 size-12 bg-background @4xl:left-12 @4xl:size-14'>
        {TRIANGLES.map(({ name, side, shape, number }, index) => (
          <TapTooltip
            key={name}
            content={name}
            label={`${index + 1}. ${name}`}
            side={side}
            className={cn(
              "absolute cursor-pointer font-bold outline-none hover:bg-anzac-200 focus-visible:bg-foreground focus-visible:text-background",
              shape,
            )}
          >
            <span className={cn("absolute -translate-1/2", number)}>
              {index + 1}
            </span>
          </TapTooltip>
        ))}
        {/* Over the triangles, so none of them covers a line. */}
        <svg
          aria-hidden
          viewBox='0 0 100 100'
          className='pointer-events-none absolute inset-0 size-full overflow-visible'
        >
          <path
            d='M0 0H100V100H0ZL100 100M100 0L0 100'
            strokeWidth='1.5'
            strokeLinejoin='round'
            className='fill-none stroke-foreground'
          />
        </svg>
      </div>
      <div className='grid grid-cols-2 gap-x-3 gap-y-(--line)'>
        {mosaicKey(genres).map(({ detail, title, side, bands }, index) => (
          <section
            key={detail}
            aria-labelledby={`${id}-${detail}`}
            className='min-w-0'
          >
            <h2
              id={`${id}-${detail}`}
              className='h-[calc(var(--line)*1.25)] text-lg leading-none font-bold whitespace-nowrap @max-xs:text-base @max-xs:leading-none @4xl:text-xl @4xl:leading-none'
            >
              {index + 1}. {title}
              <span className='sr-only'>, the {side} triangle</span>
            </h2>
            <ul>
              {bands.map(({ name, band }) => (
                <li key={name} className={LINE}>
                  <Swatch color={bandColor(detail, band)} />
                  {name}
                </li>
              ))}
            </ul>
            {/* On the one line the key has free. */}
            {detail === "pages" && (
              <p className={LINE}>
                <Swatch color={bandColor(detail, null)} />
                <span>
                  <span aria-hidden>1–4. </span>Not known
                  <span className='sr-only'>, in any triangle</span>
                </span>
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};
