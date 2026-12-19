"use client";

import { Button } from "@/components/ui/button";
import { useEffect, useId, useRef, useState } from "react";

// The synopsis, folded to a few lines with "Show more" when it's longer, so a
// long one doesn't push the details down. The full text is always in the page
// for screen readers; only the CSS cuts it.
export function Synopsis({ text }: Readonly<{ text: string }>) {
  const id = useId();
  const textRef = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);

  // Measured folded, and again when the width changes; once open, it stays
  // foldable.
  useEffect(() => {
    const element = textRef.current;
    if (!element || open) return;
    const measure = () => setLong(element.scrollHeight > element.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [open]);

  return (
    <section aria-labelledby={`${id}-heading`} className='flex flex-col gap-2'>
      <h2 id={`${id}-heading`} className='text-lg font-semibold border-b pb-2'>
        Synopsis
      </h2>
      <p
        id={`${id}-text`}
        ref={textRef}
        className={open ? "whitespace-pre-line" : "line-clamp-4 whitespace-pre-line"}
      >
        {text}
      </p>
      {(long || open) && (
        <Button
          variant='link'
          className='self-start px-0'
          aria-expanded={open}
          aria-controls={`${id}-text`}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? "Show less" : "Show more"}
        </Button>
      )}
    </section>
  );
}
