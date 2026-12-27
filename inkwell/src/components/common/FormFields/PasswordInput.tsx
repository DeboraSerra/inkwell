"use client";

import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { Eye, EyeOff } from "lucide-react";
import { type ComponentProps, useState } from "react";

// A password input with a button that shows or hides what's typed. It starts
// hidden, and the label is the caller's. `what` names it in the button, for a
// form with more than one.
export function PasswordInput({
  what = "password",
  ...props
}: Readonly<Omit<ComponentProps<"input">, "type"> & { what?: string }>) {
  const [isShown, setIsShown] = useState(false);
  return (
    <InputGroup>
      {/* Shown, it's a text input, which phones would capitalize and correct. */}
      <InputGroupInput {...props} type={isShown ? "text" : "password"} autoCapitalize='none' autoCorrect='off' spellCheck={false} />
      <InputGroupAddon align='inline-end'>
        <InputGroupButton
          size='icon-xs'
          aria-label={`${isShown ? "Hide" : "Show"} ${what}`}
          onClick={() => setIsShown(!isShown)}
        >
          {isShown ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}
