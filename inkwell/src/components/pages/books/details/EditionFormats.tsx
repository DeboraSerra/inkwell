import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { BookFormat } from "@/generated/prisma/enums";
import { FORMAT_LABELS } from "@/lib/formats";
import { useId } from "react";

// The formats one edition is owned in.
export function EditionFormats({
  formats,
  onChange,
}: Readonly<{ formats: BookFormat[]; onChange: (formats: BookFormat[]) => void }>) {
  const uid = useId();
  return (
    <FieldSet>
      <FieldLegend variant='label'>Formats owned in this edition</FieldLegend>
      <div className='flex flex-wrap gap-4'>
        {Object.values(BookFormat).map((format) => (
          <Field key={format} orientation='horizontal' className='w-auto'>
            <Checkbox
              id={`${uid}-${format}`}
              checked={formats.includes(format)}
              onCheckedChange={(checked) =>
                onChange(checked ? [...formats, format] : formats.filter((other) => other !== format))
              }
            />
            <FieldLabel htmlFor={`${uid}-${format}`} className='font-normal'>
              {FORMAT_LABELS[format].title}
            </FieldLabel>
          </Field>
        ))}
      </div>
    </FieldSet>
  );
}
