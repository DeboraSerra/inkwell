import { cn } from "cn";
import { type ReactNode, useId } from "react";

// A page of the notebook (11a1): dotted paper, written by hand: the font
// is small for its size, so text is text-xl.
// Whatever is inside takes the paper's colors; dialogs and menus it opens are
// outside it, so they keep the app's. Of two pages side by side, the one the
// address opens has the h1.
export function Paper({
  title,
  heading: Heading = "h1",
  className,
  children,
}: Readonly<{
  title: string;
  heading?: "h1" | "h2";
  className?: string;
  children: ReactNode;
}>) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "relative notebook paper min-h-full rounded-sm px-4 py-5 font-hand text-xl leading-6 shadow-md wrap-anywhere sm:px-12",
        className,
      )}
    >
      {/* The opened page's title takes the focus after a turn, to be announced. */}
      <Heading
        id={headingId}
        tabIndex={Heading === "h1" ? -1 : undefined}
        className='mb-6 text-center font-hand text-4xl leading-12 font-bold outline-none'
      >
        {title}
      </Heading>
      {children}
    </section>
  );
}
