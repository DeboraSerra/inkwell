"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { useId, useState } from "react";
import { timeZoneLabel } from "@/lib/profile-text";

// Every timezone the browser knows, searchable. The one already saved is kept
// in the list even when this browser doesn't name it.
export function TimeZoneField({
  value: saved,
  error,
}: Readonly<{ value: string | null; error?: string }>) {
  const id = useId();
  const [value, setValue] = useState(saved);
  const [zones] = useState(() => [
    ...new Set([...(saved ? [saved] : []), ...Intl.supportedValuesOf("timeZone")]),
  ]);
  return (
    <Field>
      <FieldLabel htmlFor={id}>Timezone</FieldLabel>
      <input type='hidden' name='timeZone' value={value ?? ""} />
      <Combobox
        items={zones}
        value={value}
        onValueChange={setValue}
        itemToStringLabel={timeZoneLabel}
      >
        <ComboboxInput
          id={id}
          placeholder='Search, like Lisbon'
          autoComplete='off'
          // 1Password ignores autoComplete.
          data-1p-ignore
          // Its icon button has no name. A click on the field opens the list, and
          // emptying it goes back to the browser's timezone.
          showTrigger={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <ComboboxContent>
          <ComboboxEmpty>No timezone found.</ComboboxEmpty>
          <ComboboxList>
            {(zone: string) => (
              <ComboboxItem key={zone} value={zone}>
                {timeZoneLabel(zone)}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </Field>
  );
}
