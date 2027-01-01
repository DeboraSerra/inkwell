import { Field, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { canRollFor } from "@/lib/dice-challenges";
import { MAX_DICE_BOOKS } from "@/server/librarian/librarian.rules";
import type { DiceChallenge } from "@/types/librarian.type";
import { useId } from "react";

const countOf = (challenge: DiceChallenge) => {
  if (!canRollFor(challenge)) return "1 book, too few to roll";
  return `${challenge.books.length} books`;
};

// The challenge whose books go on the die, picked by chance.
export function ChallengeChoice({
  challenges,
  value,
  onChange,
}: Readonly<{
  challenges: DiceChallenge[];
  value?: string;
  onChange: (id: string) => void;
}>) {
  const uid = useId();
  return (
    <>
      <p id={`${uid}-about`} className='text-sm text-muted-foreground'>
        Puts up to {MAX_DICE_BOOKS} random books that fit the challenge on the
        die.
      </p>
      <RadioGroup
        aria-label='Challenge to roll for'
        aria-describedby={`${uid}-about`}
        value={value}
        onValueChange={(id) => onChange(String(id))}
        className='flex flex-col gap-1'
      >
        {challenges.map((challenge) => (
          <Field
            key={challenge.id}
            orientation='horizontal'
            className='rounded-md px-2 hover:bg-muted has-data-disabled:opacity-50'
          >
            <RadioGroupItem
              id={`${uid}-${challenge.id}`}
              value={challenge.id}
              disabled={!canRollFor(challenge)}
            />
            <FieldLabel
              htmlFor={`${uid}-${challenge.id}`}
              className='min-w-0 grow cursor-pointer justify-between py-2.5 font-normal'
            >
              <span className='min-w-0 wrap-anywhere'>{challenge.name}</span>{" "}
              <span className='shrink-0 text-xs text-muted-foreground'>
                {countOf(challenge)}
              </span>
            </FieldLabel>
          </Field>
        ))}
      </RadioGroup>
    </>
  );
}
