"use client";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { bringUnfinishedSeries } from "@/server/series/series.controller";
import { History } from "lucide-react";
import { useTransition } from "react";

// On an empty tracker, takes the series the year before left unfinished (11d3).
// It goes away once they're here, so the focus is handed on by `onDone`.
export const BringSeries = ({ year, count, onDone }: Readonly<{ year: number; count: number; onDone: () => void }>) => {
  const [isBringing, startBringing] = useTransition();
  const bring = () => {
    if (isBringing) return;
    startBringing(async () => {
      const result = await bringUnfinishedSeries(year).catch(() => ({ error: "The series couldn't be brought. Try again.", count: undefined }));
      if (result.error) {
        toast.add({ description: result.error, type: "error" });
        return;
      }
      onDone();
      // None when another tab already did it.
      toast.add({ description: result.count ? `${result.count} unfinished series brought from ${year - 1}.` : "They're already on your tracker." });
    });
  };
  return (
    <Button
      type='button'
      variant='ghost'
      aria-disabled={isBringing}
      onClick={bring}
      className='mx-auto mb-2 flex h-auto min-h-8 text-xl whitespace-normal'
    >
      <History size={16} aria-hidden />
      Bring {count} unfinished from {year - 1}
    </Button>
  );
};
