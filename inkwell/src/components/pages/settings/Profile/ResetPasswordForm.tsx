"use client";

import { PasswordInput } from "@/components/common/FormFields/PasswordInput";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { changePassword } from "@/config/firebase-session";
import { useSmoothHeight } from "@/hooks/use-smooth-height";
import { isRepeatWrong, MIN_PASSWORD_LENGTH, PASSWORDS_DIFFER, TOO_MANY_ATTEMPTS, WEAK_PASSWORD } from "@/lib/password";
import type { ResetPasswordErrors } from "@/types/ui.type";
import { type FormEvent, type SubmitEvent, useEffect, useId, useRef, useState, useTransition } from "react";

const WRONG_CURRENT = "That isn't your current password.";

function errorsFor(code: string | undefined): ResetPasswordErrors {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return { current: WRONG_CURRENT };
    case "auth/weak-password":
      return { next: WEAK_PASSWORD };
    case "auth/too-many-requests":
      return { form: TOO_MANY_ATTEMPTS };
    default:
      return { form: "Your password couldn't be changed. Please try again." };
  }
}

// Undefined when they can be tried.
function check(current: string, next: string, repeat: string): ResetPasswordErrors | undefined {
  if (!current) return { current: "Enter your current password." };
  if (next.length < MIN_PASSWORD_LENGTH) return { next: WEAK_PASSWORD };
  if (next === current) return { next: "Choose one that's different from your current password." };
  if (repeat !== next) return { repeat: PASSWORDS_DIFFER };
  return undefined;
}

// Changes the reader's password (Phase 10d), then signs them out on
// their other devices. Only for an account that has one. The fields open from a button.
export const ResetPasswordForm = ({ email }: Readonly<{ email: string }>) => {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const openButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  const [errors, setErrors] = useState<ResetPasswordErrors>({});
  const [isPending, startTransition] = useTransition();
  const { box, remember } = useSmoothHeight<HTMLDivElement>(isOpen ? errors : null);

  // What had the focus is gone after each switch.
  useEffect(() => {
    if (isOpen) form.current?.querySelector<HTMLInputElement>("input[name=currentPassword]")?.focus();
    else if (wasOpen.current) openButton.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);

  // Cancel does nothing while the password is being changed: it's too late.
  const show = (open: boolean) => {
    remember();
    setErrors({});
    setIsOpen(open);
  };
  const explain = (problem: ResetPasswordErrors) => {
    remember();
    setErrors(problem);
  };

  const checkRepeat = (event: FormEvent<HTMLFormElement>) => {
    const { name } = event.target as HTMLInputElement;
    if (name !== "newPassword" && name !== "repeatPassword") return;
    const fields = new FormData(event.currentTarget);
    const isShown = Boolean(errors.repeat);
    const isWrong = isRepeatWrong(String(fields.get("newPassword")), String(fields.get("repeatPassword")), isShown);
    if (isWrong !== isShown) explain({ ...errors, repeat: isWrong ? PASSWORDS_DIFFER : undefined });
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Ignored rather than disabled while saving, which would drop the focus.
    if (isPending) return;
    const fields = new FormData(event.currentTarget);
    const current = String(fields.get("currentPassword") ?? "");
    const next = String(fields.get("newPassword") ?? "");
    const problem = check(current, next, String(fields.get("repeatPassword") ?? ""));
    explain(problem ?? {});
    if (problem) return;
    startTransition(async () => {
      try {
        if (!(await changePassword(email, current, next))) {
          explain({ form: "Your password is changed, but this device was signed out. Reload the page and sign in with the new one." });
          return;
        }
      } catch (error) {
        explain(errorsFor((error as { code?: string }).code));
        return;
      }
      show(false);
      toast.add({ description: "Your password is changed. Your other devices are signed out." });
    });
  };

  const field = (key: "current" | "next" | "repeat", name: string, label: string, autoComplete: string) => (
    <Field>
      <FieldLabel htmlFor={`${id}-${key}`} className='text-muted-foreground'>
        {label}
      </FieldLabel>
      <PasswordInput
        id={`${id}-${key}`}
        name={name}
        what={label.toLowerCase()}
        autoComplete={autoComplete}
        maxLength={128}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={errors[key] ? `${id}-${key}-error` : undefined}
      />
      <FieldError id={`${id}-${key}-error`}>{errors[key]}</FieldError>
    </Field>
  );

  if (!isOpen) {
    return (
      <div ref={box} className='flex justify-end'>
        <Button ref={openButton} type='button' variant='outline' onClick={() => show(true)}>
          Reset password
        </Button>
      </div>
    );
  }

  return (
    <div ref={box}>
      <form ref={form} onChange={checkRepeat} onSubmit={handleSubmit} noValidate aria-label='Reset password' aria-busy={isPending} className='flex flex-col gap-3'>
        {/* Tells password managers which account the new password is for. */}
        <input type='email' name='email' autoComplete='username' value={email} readOnly hidden />
        {field("current", "currentPassword", "Current password", "current-password")}
        {field("next", "newPassword", "New password", "new-password")}
        {field("repeat", "repeatPassword", "Repeat new password", "new-password")}
        <p className='text-sm text-muted-foreground'>
          You’ll stay signed in here, and be signed out on your other devices.
        </p>
        {errors.form && (
          <p role='alert' className='text-sm text-destructive'>
            {errors.form}
          </p>
        )}
        <div className='flex justify-end gap-2'>
          <Button type='button' variant='secondary' onClick={() => !isPending && show(false)}>
            Cancel
          </Button>
          <Button type='submit'>{isPending ? "Resetting…" : "Reset password"}</Button>
        </div>
      </form>
    </div>
  );
};
