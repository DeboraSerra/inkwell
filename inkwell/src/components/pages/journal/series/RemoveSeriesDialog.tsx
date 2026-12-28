"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { toast } from "@/components/ui/toast";
import { removeSeries } from "@/server/series/series.controller";
import type { TrackedSeries } from "@/types/series.type";
import { useTransition } from "react";

export const RemoveSeriesDialog = ({
  series,
  onClose,
  finalFocus,
}: Readonly<{ series: TrackedSeries; onClose: () => void; finalFocus: () => HTMLElement | true }>) => {
  const [, startRemoving] = useTransition();
  const remove = () =>
    startRemoving(async () => {
      const { error } = await removeSeries(series.id);
      toast.add(error ? { description: error, type: "error" } : { description: `${series.name} is off your tracker.` });
    });
  return (
    <BookDialog
      open
      onOpenChange={(open) => !open && onClose()}
      heading={`Remove ${series.name}?`}
      description='It leaves this year’s tracker. Your books stay where they are.'
      confirmText='Remove'
      btnVariant='destructive'
      onConfirm={remove}
      finalFocus={finalFocus}
    />
  );
};
