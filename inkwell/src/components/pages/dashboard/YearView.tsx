"use client";

import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { loadDashboardYear } from "@/server/dashboard/dashboard.controller";
import { cn } from "cn";
import { Fragment, type ReactNode, startTransition, useEffect, useState } from "react";

// The dashboard with the year select over it. `children` are this year's
// sections, sent with the page; another year's load when it's picked. `always`
// is what doesn't follow the year. With no years, there's nothing to
// pick. The year isn't kept: a reload starts on this one.
export function YearView({
  current,
  years,
  always,
  children,
}: Readonly<{ current: number; years: number[]; always: ReactNode; children: ReactNode }>) {
  const [picked, setPicked] = useState<number>();
  const [loaded, setLoaded] = useState<{ year: number; sections: ReactNode }>();
  const [error, setError] = useState<string>();
  const year = picked ?? current;

  // Runs again when `children` changes too: the page was refreshed after a
  // change, which can be to the year showing.
  // biome-ignore lint/correctness/useExhaustiveDependencies: see above.
  useEffect(() => {
    if (year === current) {
      setLoaded(undefined);
      return;
    }
    let closed = false;
    const load = async () => {
      const result = await loadDashboardYear(year).catch(() => ({ sections: undefined, error: undefined }));
      if (closed) return;
      if (result.sections) {
        // Keeps what's showing until the refreshed sections are ready.
        startTransition(() => setLoaded({ year, sections: result.sections }));
      } else {
        setError(result.error ?? `${year} couldn't be loaded, so this is ${current}. Try it again.`);
        setPicked(undefined);
      }
    };
    load();
    return () => {
      closed = true;
    };
  }, [year, current, children]);

  const other = year === current ? undefined : loaded;
  const isLoading = year !== current && loaded?.year !== year;
  const items = years.map((value) => ({ label: String(value), value }));

  return (
    <>
      <div className='flex flex-wrap items-center justify-end gap-3 empty:hidden'>
        {error && (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        )}
        {years.length > 0 && (
          <Select
            items={items}
            value={year}
            onValueChange={(value) => {
              setError(undefined);
              setPicked(value ?? undefined);
            }}
          >
            <SelectTrigger aria-label='Year shown'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent align='end' className='w-fit min-w-0'>
              <SelectGroup>
                {items.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        )}
      </div>
      <div className='grid grid-flow-dense grid-cols-12 gap-4 overflow-y-auto'>
        {always}
        {/* Its sections are the grid's own items. */}
        <div aria-busy={isLoading} className={cn("contents", isLoading && "*:opacity-50")}>
          <Fragment key={other?.year ?? current}>{other ? other.sections : children}</Fragment>
        </div>
      </div>
    </>
  );
}
