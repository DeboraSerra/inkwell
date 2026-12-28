import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { bingoSquares } from "@/server/challenges/bingo.rules";
import { dealBingo } from "@/server/challenges/challenge.controller";
import type { BingoDeal, DealResult, DealtBingo } from "@/types/challenges.type";
import { Shuffle } from "lucide-react";
import { type ReactNode, startTransition, useState, useTransition } from "react";
import { BingoCard } from "./BingoCard";

// A new bingo card, seen before starting it (11g4): shuffling deals another, as often
// as the reader likes, with a shape of its own. `children` is the line that opens it.
export const StartBingo = ({
  year,
  isStarting,
  onStart,
  className,
  children,
}: Readonly<{ year: number; isStarting: boolean; onStart: (card: BingoDeal) => void; className: string; children: ReactNode }>) => {
  const [isOpen, setIsOpen] = useState(false);
  const [card, setCard] = useState<DealtBingo>();
  const prompts = card?.prompts ?? [];
  const [isDealing, startDealing] = useTransition();
  const deal = () => {
    if (isDealing || isStarting) return;
    startDealing(async () => {
      const dealt: DealResult = await dealBingo(year).catch(() => ({ error: "A card couldn't be made. Try again." }));
      // With the buttons, so a click as soon as the card shows isn't lost.
      startTransition(() => {
        if (dealt.card) setCard(dealt.card);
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
      <DialogTrigger className={className}>{children}</DialogTrigger>
      <DialogContent className='max-h-[calc(100dvh-1rem)] overflow-y-auto sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>Your bingo card</DialogTitle>
          <DialogDescription>Shuffle until you like it. Once started, its squares stay the same.</DialogDescription>
        </DialogHeader>
        <div aria-busy={isDealing} className='px-0.5'>
          <BingoCard squares={bingoSquares(prompts).map((square) => ({ ...square, read: null }))} shape={card?.shape ?? "HEART"} className='h-88' />
        </div>
        <p role='status' className='min-h-5 text-center text-sm'>
          <span className='sr-only'>{isDealing ? "Dealing a card." : card && `A card starting with ${prompts.slice(0, 3).join(", ")}.`} </span>
          {card && `Your TBR can fill ${card.fillable} of ${prompts.length} squares`}
        </p>
        <DialogFooter className='flex-row justify-end'>
          <Button type='button' variant='outline' aria-disabled={isDealing || isStarting} onClick={deal}>
            <Shuffle aria-hidden /> Shuffle
          </Button>
          <Button type='button' aria-disabled={isDealing || isStarting || !card} onClick={() => !isDealing && card && onStart({ prompts, shape: card.shape })}>
            Start
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
