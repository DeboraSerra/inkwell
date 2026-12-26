import { cn } from "cn";
import { Info } from "lucide-react";
import { type ReactNode, useId } from "react";
import { TapTooltip } from "./TapTooltip";

// A titled box for a section of the dashboard: `action` goes beside the title.
export function Frame({
  title,
  action,
  children,
  className,
  info,
}: Readonly<{
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  info?: ReactNode;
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
        <h2 className='flex text-lg font-semibold items-center gap-1'>
          <span id={headingId}>{title}</span>
          {info ? (
            <TapTooltip content={info} label={`About ${title}`}>
              <Info size={16} />
            </TapTooltip>
          ) : null}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
