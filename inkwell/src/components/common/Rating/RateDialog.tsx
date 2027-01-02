"use client";

import { BookDialog } from "@/components/common/BookDialogs";
import { FormatChoice } from "@/components/common/FormFields/FormatChoice";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { ratingWords, spiceWords } from "@/lib/rating-words";
import { inOrder } from "@/server/reviews/formats-read.rules";
import { saveRatings } from "@/server/reviews/reviews.controller";
import type { RatedRead } from "@/types/reviews.type";
import { Flame, Lightbulb } from "lucide-react";
import {
  type SubmitEvent,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { Peppers } from "./Peppers";
import { RatingGuide } from "./RatingGuide";
import { SpiceDialog } from "./SpiceDialog";
import { StarRating } from "./StarRating";

// The one that's chosen, or the first.
const choiceIn = (group: HTMLElement | null) =>
  group?.querySelector<HTMLElement>("[role=radio][aria-checked=true]") ??
  group?.querySelector<HTMLElement>("[role=radio]");

// Both ratings of a finished read (11.2b) and the formats it was read in (11.2b2): the stars, with questions that help choose them,
// and the spice, only where the reader adds it, each in a second dialog (asked by the
// user). `isOffered` is when a book was just
// finished, and they can be left for later: the formats are then only asked when they aren't
// known already (asked by the user).
export const RateDialog = ({
  read,
  isOffered = false,
  onClose,
}: Readonly<{ read: RatedRead; isOffered?: boolean; onClose: () => void }>) => {
  const id = useId();
  const [rating, setRating] = useState(read.rating);
  const [spice, setSpice] = useState(read.spice);
  const [formats, setFormats] = useState(read.formats);
  const [isAsking, setIsAsking] = useState(false);
  const [isAddingSpice, setIsAddingSpice] = useState(false);
  // Each opening of the questions starts them anew. Both second dialogs stay here when
  // closed, since one removed can't leave the focus on something that has just appeared.
  const [opening, setOpening] = useState(0);
  const [error, setError] = useState<string>();
  const [isSaving, startSaving] = useTransition();
  const stars = useRef<HTMLDivElement>(null);
  const helper = useRef<HTMLButtonElement>(null);
  const spiceButton = useRef<HTMLButtonElement>(null);
  // The questions leave the focus on the stars they chose, or on their button.
  const hasChosen = useRef(false);

  const ask = () => {
    hasChosen.current = false;
    setOpening(opening + 1);
    setIsAsking(true);
  };
  const takeRating = (rated: number) => {
    hasChosen.current = true;
    setRating(rated);
    setIsAsking(false);
  };
  // These go away when pressed, so the focus goes to what's left.
  const clearRating = () => {
    setRating(null);
    requestAnimationFrame(() => choiceIn(stars.current)?.focus());
  };
  const removeSpice = () => {
    setSpice(null);
    requestAnimationFrame(() => spiceButton.current?.focus());
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    const isSame = rating === read.rating && spice === read.spice && inOrder(formats).join() === inOrder(read.formats).join();
    if (isSame) {
      onClose();
      return;
    }
    startSaving(async () => {
      const { error: problem } = await saveRatings(read.id, rating, spice, formats);
      if (problem) {
        setError(problem);
        return;
      }
      onClose();
      toast.add({ description: "Your review is saved." });
    });
  };

  return (
    <BookDialog
      open
      onOpenChange={(open) => !open && onClose()}
      heading={<span className='block pr-7 wrap-anywhere'>{read.title}</span>}
      description={isOffered && "You finished it! How was it?"}
      confirmText={isSaving ? "Saving..." : "Save"}
      cancelText={isOffered ? "Not now" : "Cancel"}
      formId={`${id}-form`}
      btnDisabled={isSaving}
    >
      <form
        id={`${id}-form`}
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isSaving}
        className='flex flex-col gap-5'
      >
        <div className='flex flex-col items-start gap-2'>
          <h3 id={`${id}-rating`} className='sr-only'>
            Your rating
          </h3>
          <StarRating
            ref={stars}
            value={rating}
            onChange={setRating}
            labelledBy={`${id}-rating`}
          />
          <div className='flex min-h-8 flex-wrap items-center gap-x-3 text-sm'>
            <span role='status' className='sr-only'>
              {ratingWords(rating)}
            </span>
            <Button
              ref={helper}
              type='button'
              variant='outline'
              size='sm'
              onClick={ask}
            >
              <Lightbulb aria-hidden /> Help me choose
            </Button>
            {rating !== null && (
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={clearRating}
                aria-label='Clear your rating'
              >
                Clear
              </Button>
            )}
          </div>
        </div>
        {spice === null ? (
          <Button
            ref={spiceButton}
            type='button'
            variant='outline'
            size='sm'
            className='self-start'
            onClick={() => setIsAddingSpice(true)}
          >
            <Flame aria-hidden /> Add a spice rating
          </Button>
        ) : (
          <div className='flex flex-col items-start gap-x-2 gap-y-1'>
            <Peppers spice={spice} size='size-12' />
            <span className='sr-only'>{spiceWords(spice)}</span>
            <div className='flex min-h-8 flex-wrap items-center gap-x-3 text-sm'>
              <Button
                ref={spiceButton}
                type='button'
                variant='outline'
                size='sm'
                onClick={() => setIsAddingSpice(true)}
                aria-label='Change the spice rating'
              >
                Change
              </Button>
              <Button
                type='button'
                variant='ghost'
                size='sm'
                onClick={removeSpice}
                aria-label='Remove the spice rating'
              >
                Clear
              </Button>
            </div>
          </div>
        )}
        {(!isOffered || read.formats.length === 0) && (
          <FormatChoice legend='How did you read it?' formats={formats} onChange={setFormats} />
        )}
        {error && (
          <p role='alert' className='text-sm text-destructive'>
            {error}
          </p>
        )}
      </form>
      <RatingGuide
        key={opening}
        open={isAsking}
        onRated={takeRating}
        onClose={() => setIsAsking(false)}
        finalFocus={() =>
          (hasChosen.current ? choiceIn(stars.current) : helper.current) ?? true
        }
      />
      <SpiceDialog
        open={isAddingSpice}
        spice={spice}
        onChosen={setSpice}
        onClose={() => setIsAddingSpice(false)}
        finalFocus={() => spiceButton.current ?? true}
      />
    </BookDialog>
  );
};
