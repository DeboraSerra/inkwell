import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { Shuffle } from "lucide-react";
import { type ReactNode, startTransition, useState, useTransition } from "react";

// A new card, seen before starting it: shuffling deals another, as often as the reader
// likes. `trigger` is the line that opens it, `children` draws the card, and `note` is what's
// said under it, with `spoken` for screen readers.
export function StartCardDialog<T>({
  title,
  description,
  isStarting,
  deal: dealCard,
  onStart,
  spoken,
  note,
  trigger,
  className,
  children,
}: Readonly<{
  title: string;
  description: string;
  isStarting: boolean;
  deal: () => Promise<{ card?: T; error?: string }>;
  onStart: (card: T) => void;
  spoken: (card: T) => string;
  note?: (card: T) => string;
  trigger: ReactNode;
  className: string;
  children: (card: T | undefined) => ReactNode;
}>) {
  const [isOpen, setIsOpen] = useState(false);
  const [card, setCard] = useState<T>();
  const [isDealing, startDealing] = useTransition();
  const deal = () => {
    if (isDealing || isStarting) return;
    startDealing(async () => {
      const dealt: { card?: T; error?: string } = await dealCard().catch(() => ({ error: "A card couldn't be made. Try again." }));
      // With the buttons, so a click as soon as the card shows isn't lost.
      startTransition(() => {
        if (dealt.card) setCard(() => dealt.card);
      });
      if (dealt.error) toast.add({ description: dealt.error, type: "error" });
    });
  };
  const open = (next: boolean) => {
    setIsOpen(next);
    // The last one dealt is still there when it's opened again.
    if (next && !card) deal();
  };
  return (
    <Dialog open={isOpen} onOpenChange={open}>
      <DialogTrigger className={className}>{trigger}</DialogTrigger>
      <DialogContent className='max-h-[calc(100dvh-1rem)] overflow-y-auto sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div aria-busy={isDealing} className='px-0.5'>
          {children(card)}
        </div>
        <p role='status' className='min-h-5 text-center text-sm'>
          <span className='sr-only'>{isDealing ? "Dealing a card." : card && spoken(card)} </span>
          {card && note?.(card)}
        </p>
        <DialogFooter className='flex-row justify-end'>
          <Button type='button' variant='outline' aria-disabled={isDealing || isStarting} onClick={deal}>
            <Shuffle aria-hidden /> Shuffle
          </Button>
          <Button type='button' aria-disabled={isDealing || isStarting || !card} onClick={() => !isDealing && card && onStart(card)}>
            Start
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
