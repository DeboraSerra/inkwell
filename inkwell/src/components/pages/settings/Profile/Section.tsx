import { cn } from "cn";
import { useId } from "react";

// What the reader shares with others: for now, a public wishlist link (8.2f).
export const Section = ({
  children,
  title,
  isLast = false,
}: Readonly<{
  children?: React.ReactNode;
  title: string;
  isLast?: boolean;
}>) => {
  const headingId = useId();
  return (
    <section
      className={cn(
        "flex justify-between gap-3 py-4 md:py-5",
        !isLast && "border-b",
      )}
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className='text-lg font-semibold'>
        {title}
      </h2>
      <div className='max-w-[70%]'>{children}</div>
    </section>
  );
};
