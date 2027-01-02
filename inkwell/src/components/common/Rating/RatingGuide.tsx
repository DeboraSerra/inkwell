import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FIRST_QUESTION, RATING_QUESTIONS } from "@/lib/rating-guide";
import type { GuideAnswer, GuideQuestion } from "@/types/reviews.type";
import { useEffect, useRef, useState } from "react";

// Asks one question at a time until the answers lead to a rating, over the rating's dialog.
export const RatingGuide = ({
  open,
  onRated,
  onClose,
  finalFocus,
}: Readonly<{
  open: boolean;
  onRated: (rating: number) => void;
  onClose: () => void;
  finalFocus: () => HTMLElement | true;
}>) => {
  // Those asked so far, the last one being answered.
  const [asked, setAsked] = useState<GuideQuestion[]>([FIRST_QUESTION]);
  const { text, answers } = RATING_QUESTIONS[asked.at(-1) ?? FIRST_QUESTION];
  // Each question gets the focus, which its answers' buttons take away with them.
  const question = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (text) question.current?.focus();
  }, [text]);

  const answer = (leadsTo: GuideAnswer) => {
    if (typeof leadsTo === "number") onRated(leadsTo);
    else setAsked([...asked, leadsTo]);
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent initialFocus={question} finalFocus={finalFocus}>
        <DialogHeader className='sr-only'>
          <DialogTitle>Help me choose</DialogTitle>
        </DialogHeader>
        <p ref={question} tabIndex={-1} className='text-base outline-none'>
          {text}
        </p>
        <div className='grid auto-cols-fr grid-flow-col gap-2'>
          {answers.map(({ text: label, leadsTo }) => (
            <Button
              key={`${text} ${label}`}
              type='button'
              variant='outline'
              onClick={() => answer(leadsTo)}
            >
              {label}
            </Button>
          ))}
        </div>
        <Button
          type='button'
          variant='ghost'
          size='sm'
          className='justify-self-start'
          disabled={asked.length <= 1}
          onClick={() =>
            asked.length > 1 ? setAsked(asked.slice(0, -1)) : onClose()
          }
        >
          Back
        </Button>
      </DialogContent>
    </Dialog>
  );
};
