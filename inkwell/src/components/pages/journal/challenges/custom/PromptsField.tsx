import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { ChallengeFormat } from "@/generated/prisma/enums";
import { CUSTOM_LIMITS, customPrompts, isFullOfLines, limitLines, promptsTooMuch } from "@/server/challenges/custom.rules";
import { type Ref, useId, useState } from "react";

// A prompt on each line, so a list from elsewhere can be pasted. It takes no more lines
// than the format does. What's too much is said while typing, and `error` is what else is
// wrong once sent.
export const PromptsField = ({
  ref,
  value,
  onChange,
  format,
  error,
}: Readonly<{ ref: Ref<HTMLTextAreaElement>; value: string; onChange: (text: string) => void; format: ChallengeFormat; error?: string }>) => {
  const id = useId();
  const [wasCut, setWasCut] = useState(false);
  const { prompts: most, length } = CUSTOM_LIMITS[format];
  const prompts = customPrompts(value);
  const problem = promptsTooMuch(prompts, format) ?? error;
  const type = (typed: string) => {
    const kept = limitLines(typed, value, most);
    setWasCut(customPrompts(kept).length < customPrompts(typed).length);
    onChange(kept);
  };
  return (
    <Field>
      {/* Above the field: under it, a phone's keyboard or the buttons would hide it. */}
      <div className='flex items-baseline justify-between gap-2'>
        <FieldLabel htmlFor={id}>
          Prompts <span className='font-normal text-muted-foreground'>*</span>
        </FieldLabel>
        <span id={`${id}-count`} className='text-sm text-muted-foreground'>
          {prompts.length} of {most}
        </span>
      </div>
      <Textarea
        ref={ref}
        id={id}
        name='prompts'
        required
        rows={12}
        autoComplete='off'
        value={value}
        aria-invalid={Boolean(problem) || undefined}
        aria-describedby={[`${id}-count`, `${id}-hint`, problem && `${id}-error`].filter(Boolean).join(" ")}
        // Refused before it's typed, so the cursor stays where it is.
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing && isFullOfLines(value, most)) event.preventDefault();
        }}
        onChange={(event) => type(event.currentTarget.value)}
        className='max-h-[30dvh] field-sizing-fixed resize-none'
      />
      <FieldDescription id={`${id}-hint`}>One on each line, of at most {length} characters.</FieldDescription>
      <p role='status' className='text-sm text-muted-foreground empty:hidden'>
        {wasCut && `Only the first ${most} fit, so the rest were left out.`}
      </p>
      <FieldError id={`${id}-error`}>{problem}</FieldError>
    </Field>
  );
};
