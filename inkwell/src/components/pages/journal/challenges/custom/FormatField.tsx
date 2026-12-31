import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { ChallengeFormat } from "@/generated/prisma/enums";
import { CUSTOM_FORMATS } from "@/lib/custom-formats";
import { CUSTOM_LIMITS } from "@/server/challenges/custom.rules";
import { useId } from "react";
import { FormatMiniature } from "./FormatMiniature";

// How the challenge is drawn, chosen by a miniature of each (asked by the user), with the
// most prompts it takes.
export const FormatField = ({ value, onChange }: Readonly<{ value: ChallengeFormat; onChange: (format: ChallengeFormat) => void }>) => {
  const id = useId();
  return (
    <div className='flex flex-col gap-2'>
      <p id={id} className='text-sm font-medium'>
        Format
      </p>
      <RadioGroup aria-labelledby={id} value={value} onValueChange={(next) => onChange(next as ChallengeFormat)} className='grid-cols-3 gap-2 sm:grid-cols-5'>
        {CUSTOM_FORMATS.map(({ format, name }) => (
          // biome-ignore lint/a11y/noLabelWithoutControl: the radio inside is its control
          <label
            key={format}
            className='relative flex cursor-pointer flex-col overflow-hidden rounded-lg border-2 border-border text-center text-xs hover:bg-muted has-data-checked:border-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50'
          >
            <FormatMiniature format={format} />
            {/* Never seen, only for the keyboard and screen readers: the border shows which is chosen. */}
            <RadioGroupItem value={format} className='absolute top-1 right-1 opacity-0' />
            <span className='px-0.5 pt-1.5 font-medium'>{name}</span>{" "}
            <span className='mt-auto px-0.5 pb-1.5 text-muted-foreground'>{CUSTOM_LIMITS[format].prompts} prompts</span>
          </label>
        ))}
      </RadioGroup>
    </div>
  );
};
