import { cn } from "cn";
import { type ReactNode, useId } from "react";

// A titled box for a section of the dashboard: `action` goes beside the title.
export function Frame({
  title,
  action,
  children,
  className,
}: Readonly<{
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}>) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "flex h-full flex-col gap-3 rounded-lg border p-4",
        className,
      )}
    >
      <div className='flex items-baseline justify-between gap-2'>
        <h2 id={headingId} className='text-lg font-semibold'>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
