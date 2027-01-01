import { cn } from "cn";
import { useId } from "react";

// What the reader shares with others: for now, a public wishlist link (8.2f).
export const Section = ({
  children,
  title,
  aside,
  isLast = false,
  ref,
  className,
  contentClassName,
  description,
}: Readonly<{
  children?: React.ReactNode;
  title: string;
  // Under the title, or beside it on a phone.
  aside?: React.ReactNode;
  isLast?: boolean;
  ref?: React.Ref<HTMLElement>;
  className?: React.HTMLAttributes<HTMLElement>["className"];
  contentClassName?: React.HTMLAttributes<HTMLElement>["className"];
  description?: React.ReactNode;
}>) => {
  const headingId = useId();
  return (
    <section
      ref={ref}
      className={cn(
        "flex flex-col md:flex-row justify-between gap-3 py-4 md:py-5",
        !isLast && "border-b",
        className,
      )}
      aria-labelledby={headingId}
    >
      <div className='flex flex-wrap items-center justify-between gap-x-5 gap-y-4 md:flex-col md:flex-nowrap md:items-start md:justify-start'>
        <div className='flex flex-col gap-1'>
          <h2 id={headingId} className='text-lg font-semibold'>
            {title}
          </h2>
          {description && (
            <p className='text-sm text-muted-foreground'>{description}</p>
          )}
        </div>
        {aside}
      </div>
      <div className={cn("w-full grow md:max-w-[70%]", contentClassName)}>
        {children}
      </div>
    </section>
  );
};
