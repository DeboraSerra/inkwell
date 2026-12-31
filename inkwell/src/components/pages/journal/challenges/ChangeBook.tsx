import { BookCover } from "@/components/common/BookCover";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "@/components/ui/toast";
import { changeSquareBook, loadSquareChoices } from "@/server/challenges/challenge.controller";
import type { ChallengeResult, ChoicesResult, SquareChoice } from "@/types/challenges.type";
import { cn } from "cn";
import { useEffect, useId, useState, useTransition } from "react";

const EMPTY = "empty";
const CHOICE = "flex cursor-pointer items-center gap-2 rounded-sm p-1 wrap-anywhere hover:bg-muted";

const Choices = ({ title, books }: Readonly<{ title: string; books: readonly SquareChoice[] }>) => {
  const id = useId();
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset's legend can't stay in view while its books scroll
    <div role='group' aria-labelledby={id} className='flex flex-col gap-0.5'>
      <p id={id} className='sticky top-0 z-10 bg-popover pb-0.5 text-xs text-muted-foreground'>
        {title}
      </p>
      {books.map(({ id: readId, title: name, authors, coverUrl }) => (
        // biome-ignore lint/a11y/noLabelWithoutControl: the radio inside is its control
        <label key={readId} className={CHOICE}>
          <RadioGroupItem value={readId} />
          <BookCover src={coverUrl} className='h-10.5 w-7' width={28} height={42} />
          <span className='min-w-0'>
            <span className='line-clamp-2 leading-tight font-medium'>{name}</span>{" "}
            {authors.length > 0 && <span className='line-clamp-1 text-xs text-muted-foreground'>{authors.join("; ")}</span>}
          </span>
        </label>
      ))}
    </div>
  );
};

const readChoices = (challengeId: string, place: number): Promise<ChoicesResult> =>
  loadSquareChoices(challengeId, place).catch(() => ({ error: "Your books couldn't be read. Try again." }));

const helpFor = (isEmpty: boolean, isFree: boolean) => {
  if (isFree) return "You can change it later, as often as you like.";
  return isEmpty ? "You can add a book only once, and can't change it after." : "You can change this square only once.";
};

// Those that seem to fit first. An empty square has no book to take out. `isFree` is a
// custom challenge's, which can change any number of times and where nothing is known to fit.
const ChooseBook = ({
  challengeId,
  place,
  choices,
  isEmpty,
  isFree,
  onDone,
}: Readonly<{ challengeId: string; place: number; choices: readonly SquareChoice[]; isEmpty: boolean; isFree: boolean; onDone: () => void }>) => {
  const id = useId();
  const [choice, setChoice] = useState<string>();
  const [isChanging, startChanging] = useTransition();
  const change = () => {
    if (!choice || isChanging) return;
    startChanging(async () => {
      const { error }: ChallengeResult = await changeSquareBook(challengeId, place, choice === EMPTY ? null : choice).catch(() => ({ error: "The book couldn't be changed. Try again." }));
      if (error) toast.add({ description: error, type: "error" });
      else onDone();
    });
  };
  const fitting = choices.filter(({ isFitting }) => isFitting);
  const others = choices.filter(({ isFitting }) => !isFitting);
  return (
    <>
      <p id={`${id}-help`} className='text-muted-foreground'>
        {helpFor(isEmpty, isFree)}
      </p>
      <RadioGroup
        aria-label='New book'
        aria-describedby={`${id}-help`}
        value={choice ?? null}
        onValueChange={(value) => setChoice(String(value))}
        className='gap-1'
      >
        {/* As much of the popup as the rest of it leaves, so the button stays in view. */}
        <div
          className={cn(
            "flex flex-col gap-2 overflow-y-auto",
            isEmpty ? "max-h-[clamp(4.5rem,calc(var(--available-height)-12rem),14rem)]" : "max-h-[clamp(4.5rem,calc(var(--available-height)-14.5rem),14rem)]",
          )}
        >
          {fitting.length > 0 && <Choices title='Fit this prompt' books={fitting} />}
          {fitting.length === 0 && !isEmpty && !isFree && <p className='text-muted-foreground'>No other book seems to fit.</p>}
          {others.length > 0 && <Choices title={isEmpty || isFree ? "Books you finished" : "Others you finished"} books={others} />}
        </div>
        {!isEmpty && (
          // biome-ignore lint/a11y/noLabelWithoutControl: the radio inside is its control
          <label className={cn(CHOICE, "border-t pt-2")}>
            <RadioGroupItem value={EMPTY} />
            {isFree ? "Take its book out" : "Leave it empty until a new read fits"}
          </label>
        )}
      </RadioGroup>
      <Button type='button' size='sm' aria-disabled={!choice || isChanging} onClick={change}>
        {isEmpty ? "Add" : "Change"}
      </Button>
    </>
  );
};

// Changes a bingo square's book, once, for one the reader thinks fits it better (asked
// by the user): any finished that year that isn't on a bingo, or none. Also a custom
// challenge's (`isFree`), as often as they like.
export const ChangeBook = ({ challengeId, place, isFree = false, onDone }: Readonly<{ challengeId: string; place: number; isFree?: boolean; onDone: () => void }>) => {
  const [result, setResult] = useState<ChoicesResult>();
  const [isLoading, startLoading] = useTransition();
  const load = () => startLoading(async () => setResult(await readChoices(challengeId, place)));

  if (result?.choices) return <ChooseBook challengeId={challengeId} place={place} choices={result.choices} isEmpty={false} isFree={isFree} onDone={onDone} />;
  return (
    <>
      <Button type='button' variant='outline' size='sm' aria-disabled={isLoading} onClick={() => !isLoading && load()}>
        {isLoading ? "Looking for books…" : "Change book"}
      </Button>
      {result?.error && <p role='alert'>{result.error}</p>}
    </>
  );
};

// Puts one of the same books in an empty square, which is a bingo square's one change. They're
// read each time its tab opens.
export const AddFinishedBook = ({ challengeId, place, isFree = false, onDone }: Readonly<{ challengeId: string; place: number; isFree?: boolean; onDone: () => void }>) => {
  const [result, setResult] = useState<ChoicesResult>();
  useEffect(() => {
    let isGone = false;
    const load = async () => {
      const loaded = await readChoices(challengeId, place);
      if (!isGone) setResult(loaded);
    };
    void load();
    return () => {
      isGone = true;
    };
  }, [challengeId, place]);

  if (result?.choices?.length) return <ChooseBook challengeId={challengeId} place={place} choices={result.choices} isEmpty isFree={isFree} onDone={onDone} />;
  return (
    <p role='status' className='text-muted-foreground'>
      {result ? (result.error ?? (isFree ? "No finished book left to add this year." : "No finished book left to add. The others are on your bingo cards.")) : "Looking for books…"}
    </p>
  );
};
