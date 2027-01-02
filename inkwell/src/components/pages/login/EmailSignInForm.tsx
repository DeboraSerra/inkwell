"use client";

import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { useState, useTransition } from "react";
import { PartialDateField } from "@/components/common/FormFields/PartialDateField";
import { PasswordInput } from "@/components/common/FormFields/PasswordInput";
import { TextField } from "@/components/common/FormFields/TextField";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { auth } from "@/config/firebase";
import { signInWithFirebase } from "@/config/firebase-session";
import { isRepeatWrong, MIN_PASSWORD_LENGTH, PASSWORDS_DIFFER, TOO_MANY_ATTEMPTS, WEAK_PASSWORD } from "@/lib/password";
import { parseProfile, signUpFields } from "@/server/auth/profile.schema";
import type { SaveProfileState } from "@/types/auth.type";
import type { SignInMode } from "@/types/ui.type";

const RESET_SENT_MESSAGE =
  "If there's an account for that email, we've sent a link to reset your password.";

const DEFAULT_ERRORS: Record<SignInMode, string> = {
  signIn: "Couldn't sign you in. Please try again.",
  signUp: "Couldn't create your account. Please try again.",
  reset: "Couldn't send the reset email. Please try again.",
};

const PENDING_LABELS: Record<SignInMode, string> = {
  signIn: "Signing in…",
  signUp: "Creating account…",
  reset: "Sending…",
};

const SUBMIT_LABELS: Record<SignInMode, string> = {
  signIn: "Sign in",
  signUp: "Create account",
  reset: "Send reset link",
};

const FOOTER_PROMPTS: Record<SignInMode, string> = {
  signIn: "New to Inkwell? ",
  signUp: "Already have an account? ",
  reset: "Remembered it? ",
};

// Firebase reports a wrong email and a wrong password the same way
// (auth/invalid-credential), so these messages never reveal which accounts exist.
function errorMessage(code: string | undefined, mode: SignInMode) {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Wrong email or password.";
    case "auth/invalid-email":
      return "Enter a valid email address.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Sign in instead.";
    case "auth/weak-password":
      return WEAK_PASSWORD;
    case "auth/too-many-requests":
      return TOO_MANY_ATTEMPTS;
    case "auth/operation-not-allowed":
      return "Email sign-in isn't enabled yet.";
    default:
      return DEFAULT_ERRORS[mode];
  }
}

async function sendResetLink(email: string) {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (e) {
    // Without Firebase's email enumeration protection an unknown email throws;
    // report success anyway so the form doesn't reveal which accounts exist.
    if ((e as { code?: string }).code !== "auth/user-not-found") throw e;
  }
}

export default function EmailSignInForm({ next, isNew = false }: Readonly<{ next?: string; isNew?: boolean }>) {
  const [mode, setMode] = useState<SignInMode>(isNew ? "signUp" : "signIn");
  const [error, setError] = useState<string | null>(null);
  const [detailErrors, setDetailErrors] = useState<SaveProfileState["errors"]>();
  const [passwordsDiffer, setPasswordsDiffer] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isSignUp = mode === "signUp";
  const isReset = mode === "reset";

  const switchMode = (to: SignInMode) => {
    setError(null);
    setDetailErrors(undefined);
    setPasswordsDiffer(false);
    setNotice(null);
    setMode(to);
  };

  const checkRepeat = (event: React.FormEvent<HTMLFormElement>) => {
    const { name } = event.target as HTMLInputElement;
    if (!isSignUp || (name !== "password" && name !== "repeatPassword")) return;
    const form = new FormData(event.currentTarget);
    setPasswordsDiffer(isRepeatWrong(String(form.get("password")), String(form.get("repeatPassword")), passwordsDiffer));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setError(null);
    setNotice(null);
    // Checked before Firebase creates the account, while it can still be fixed.
    const details = isSignUp ? signUpFields(form) : undefined;
    const { errors } = details ? parseProfile(details) : {};
    setDetailErrors(errors);
    const isWeak = isSignUp && password.length < MIN_PASSWORD_LENGTH;
    if (isWeak) setError(errorMessage("auth/weak-password", mode));
    const differs = isSignUp && !isWeak && form.get("repeatPassword") !== password;
    setPasswordsDiffer(differs);
    if (isWeak || differs || errors) return;
    startTransition(async () => {
      try {
        if (isReset) {
          await sendResetLink(email);
          setNotice(RESET_SENT_MESSAGE);
          return;
        }
        const result = await signInWithFirebase(
          () =>
            isSignUp
              ? createUserWithEmailAndPassword(auth, email, password)
              : signInWithEmailAndPassword(auth, email, password),
          next,
          details,
        );
        if (result?.error) setError(result.error);
      } catch (e) {
        setError(errorMessage((e as { code?: string }).code, mode));
      }
    });
  };

  return (
    <form onChange={checkRepeat} onSubmit={handleSubmit} className="space-y-4 text-left">
      {isReset && (
        <p className="text-sm text-muted-foreground">
          Enter your email and we'll send you a link to choose a new password.
        </p>
      )}
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
          />
        </Field>
        {!isReset && (
          <Field>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="password">Password</FieldLabel>
              {mode === "signIn" && (
                <Button
                  type="button"
                  variant="link"
                  className="h-auto p-0 text-sm"
                  onClick={() => switchMode("reset")}
                >
                  Forgot password?
                </Button>
              )}
            </div>
            {/* The key empties it when moving between signing in and creating an account. */}
            <PasswordInput
              key={mode}
              id="password"
              name="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              minLength={isSignUp ? MIN_PASSWORD_LENGTH : undefined}
              maxLength={128}
              required
            />
          </Field>
        )}
        {isSignUp && (
          <>
            <Field>
              <FieldLabel htmlFor="repeatPassword">Repeat password</FieldLabel>
              <PasswordInput
                id="repeatPassword"
                name="repeatPassword"
                what="repeated password"
                autoComplete="new-password"
                maxLength={128}
                required
                aria-invalid={passwordsDiffer || undefined}
                aria-describedby={passwordsDiffer ? "repeatPassword-error" : undefined}
              />
              <FieldError id="repeatPassword-error">{passwordsDiffer && PASSWORDS_DIFFER}</FieldError>
            </Field>
            <TextField name="name" label="Name (optional)" autoComplete="name" error={detailErrors?.name} />
            <PartialDateField
              name="birth"
              legend="Birthday (optional)"
              hidePartLabels
              error={detailErrors?.birthDate}
            />
          </>
        )}
      </FieldGroup>
      <FieldError>{error}</FieldError>
      {notice && (
        <p role="status" className="text-sm text-muted-foreground">
          {notice}
        </p>
      )}
      <Button type="submit" size="lg" disabled={isPending} className="w-full">
        {isPending ? PENDING_LABELS[mode] : SUBMIT_LABELS[mode]}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {FOOTER_PROMPTS[mode]}
        <Button
          type="button"
          variant="link"
          className="h-auto p-0"
          onClick={() => switchMode(mode === "signIn" ? "signUp" : "signIn")}
        >
          {mode === "signIn" ? "Create an account" : "Sign in"}
        </Button>
      </p>
    </form>
  );
}
