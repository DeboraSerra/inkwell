"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useLeaveWarning } from "@/hooks/use-leave-warning";
import { useVisibleArea } from "@/hooks/use-visible-area";
import { isBlank, TEXT_MAX, TOO_LONG, textLength } from "@/server/reviews/review-text.rules";
import { saveReviewText } from "@/server/reviews/reviews.controller";
import type { Draft, Review } from "@/types/reviews.type";
import { cn } from "cn";
import { Pencil } from "lucide-react";
import dynamic from "next/dynamic";
import { useRef, useState, useTransition } from "react";
import { WrittenText } from "./WrittenText";

const LINES = "paper min-h-0 grow overflow-y-auto overscroll-contain bg-local px-5 py-4.5 sm:px-10";
const NOT_SAVED = "Your thoughts couldn't be saved. They're still here: try again.";

// Only when something is written: the editor is far bigger than the rest of the page.
const RichTextEditor = dynamic(() => import("@/components/common/RichTextEditor").then((file) => file.RichTextEditor), {
  ssr: false,
  loading: () => <p className={LINES}>Opening…</p>,
});

// A sheet of paper over the notebook (11.2c, chosen by the user), to read everything the
// reader wrote of a book and to write it. It fills a phone's screen above the keyboard.
export const ThoughtsSheet = ({ review: { id, title, text }, onClose }: Readonly<{ review: Review; onClose: () => void }>) => {
  const sheet = useRef<HTMLDivElement>(null);
  const [isWriting, setIsWriting] = useState(!text);
  const [draft, setDraft] = useState<Draft>();
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState<string>();
  const [isSaving, startSaving] = useTransition();
  const isUnsaved = draft?.isChanged ?? false;
  const length = draft?.length ?? (text ? textLength(text) : 0);
  const area = useVisibleArea();
  useLeaveWarning(isUnsaved, () => setIsAsking(true));

  const leave = () => {
    if (isSaving) return;
    if (isUnsaved) setIsAsking(true);
    else onClose();
  };

  const save = () => {
    if (isSaving) return;
    if (!draft?.isChanged) return onClose();
    if (length > TEXT_MAX) return setError(TOO_LONG);
    setError(undefined);
    startSaving(async () => {
      const result = await saveReviewText(id, draft.text).catch(() => ({ error: NOT_SAVED }));
      if (result.error) return setError(result.error);
      onClose();
      toast.add({ description: isBlank(draft.text) ? "Your thoughts are removed." : "Your thoughts are saved." });
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && leave()}>
      <DialogContent
        ref={sheet}
        showCloseButton={!isWriting}
        initialFocus={() => sheet.current?.querySelector<HTMLElement>("[contenteditable]") ?? true}
        style={area}
        className='notebook top-(--visible-top,0px) flex h-(--visible-height,100dvh) max-w-full origin-top translate-y-0 flex-col gap-0 overflow-hidden rounded-none bg-background p-0 font-hand text-xl leading-6 text-foreground shadow-xl transition-[filter] data-nested-dialog-open:brightness-75 data-open:animate-[sheet-unfold_0.3s_ease-out]! sm:top-[calc(var(--visible-top,0px)+var(--visible-height,100dvh)/2)] sm:h-[min(var(--visible-height,100dvh)-3rem,52rem)] sm:max-w-2xl sm:-translate-y-1/2 sm:rounded-sm'
      >
        <header className='flex min-h-12 shrink-0 items-center gap-2 border-b border-foreground/50 px-4 py-2 sm:px-8'>
          <div className={cn("min-w-0 grow", !isWriting && "pr-8")}>
            <DialogTitle className='truncate font-hand text-2xl leading-7 font-bold'>Thoughts</DialogTitle>
            <DialogDescription className='truncate text-base leading-5'>{title}</DialogDescription>
          </div>
          {isWriting && (
            <>
              <Button variant='ghost' onClick={leave}>
                Cancel
              </Button>
              <Button onClick={save} aria-disabled={isSaving}>
                {isSaving ? "Saving…" : "Save"}
              </Button>
            </>
          )}
        </header>
        {isWriting ? (
          <>
            <RichTextEditor initial={text} label='Your thoughts' className={LINES} onChange={setDraft} />
            <footer className='flex shrink-0 justify-between gap-3 border-t border-foreground/50 px-4 py-1 text-base leading-6 sm:px-8'>
              <p role='alert' className='text-destructive'>
                {error}
              </p>
              <span className={cn("shrink-0", length > TEXT_MAX && "font-bold text-destructive")}>
                {length.toLocaleString("en")}/{TEXT_MAX.toLocaleString("en")}
              </span>
            </footer>
          </>
        ) : (
          <>
            {/* In the tab order so it scrolls with the keyboard. */}
            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls */}
            <section aria-label='Your thoughts' tabIndex={0} className={cn(LINES, "focus-visible:ring-inset focus-ring")}>
              {text && <WrittenText text={text} />}
            </section>
            <footer className='flex shrink-0 justify-end border-t border-foreground/50 px-4 py-2 sm:px-8'>
              <Button variant='outline' onClick={() => setIsWriting(true)}>
                <Pencil aria-hidden />
                Edit
              </Button>
            </footer>
          </>
        )}
        <BookDialog
          open={isAsking}
          onOpenChange={setIsAsking}
          heading='Leave without saving?'
          description="What you've changed will be lost."
          confirmText="Don't save"
          cancelText='Keep writing'
          btnVariant='destructive'
          onConfirm={onClose}
        />
      </DialogContent>
    </Dialog>
  );
};
