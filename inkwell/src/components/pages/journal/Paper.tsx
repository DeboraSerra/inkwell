import { cn } from "cn";
import { Caveat } from "next/font/google";
import { type ReactNode, useId } from "react";

const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"] });

// A page of the notebook (11a1): dotted paper, written by hand: the font
// is small for its size, so text is text-xl.
// Whatever is inside takes the paper's colors; dialogs and menus it opens are
// outside it, so they keep the app's.
export function Paper({
  title,
  className,
  children,
}: Readonly<{ title: string; className?: string; children: ReactNode }>) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        caveat.variable,
        "relative notebook paper min-h-full rounded-sm px-4 py-5 font-hand text-xl leading-6 shadow-md wrap-anywhere sm:px-12",
        className,
      )}
    >
      <h1 id={headingId} className='mb-6 text-center font-hand text-4xl leading-12 font-bold'>
        {title}
      </h1>
      {children}
    </section>
  );
}
