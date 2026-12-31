import { Field, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useId } from "react";

// What happens to the cover, authors and pages the reader edited when another edition is
// shown. Asked only when there are any.
export function KeepEditsChoice({ keep, onChange }: Readonly<{ keep: boolean; onChange: (keep: boolean) => void }>) {
  const uid = useId();
  return (
    <FieldSet>
      <FieldLegend variant='label' id={`${uid}-legend`}>
        The cover, authors or pages you edited
      </FieldLegend>
      <RadioGroup aria-labelledby={`${uid}-legend`} value={keep ? "mine" : "edition"} onValueChange={(value) => onChange(value === "mine")}>
        <Field orientation='horizontal'>
          <RadioGroupItem id={`${uid}-mine`} value='mine' />
          <FieldLabel htmlFor={`${uid}-mine`} className='font-normal'>
            Keep mine
          </FieldLabel>
        </Field>
        <Field orientation='horizontal'>
          <RadioGroupItem id={`${uid}-edition`} value='edition' />
          <FieldLabel htmlFor={`${uid}-edition`} className='font-normal'>
            Use the new edition’s
          </FieldLabel>
        </Field>
      </RadioGroup>
    </FieldSet>
  );
}
