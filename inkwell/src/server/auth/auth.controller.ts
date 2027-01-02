"use server";

// Server actions for sign-in and API tokens. Everything exported here is a
// public endpoint, so each one authenticates and validates its own input.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { DomainError } from "@/server/errors";
import { clearSessionCookie, requireUser, setSessionCookie } from "./auth.guard";
import * as authService from "./auth.service";
import { readerDay } from "./reader-day.rules";
import { parseProfile, parseTimeZone, signUpFields } from "./profile.schema";
import type { CreateTokenState, SaveProfileState } from "@/types/auth.type";

// Only allow same-site relative paths, so `?next=` can't become an open redirect.
const safeRedirectPath = (path: unknown) =>
  typeof path === "string" && path.startsWith("/") && !path.startsWith("//") ? path : "/";

const isIdToken = (value: unknown) => typeof value === "string" && value.length <= 4096;

// `details` is the optional part of the "Create an account" form. The form checks
// it before the account exists, so here a bad one is left out: the reader is
// signed in and can fill it in on their profile.
export async function signIn(idToken: string, next?: string, details?: FormData) {
  if (!isIdToken(idToken)) {
    return { error: "Invalid sign-in request." };
  }
  const changes = details instanceof FormData ? parseProfile(signUpFields(details)).changes : undefined;
  try {
    await setSessionCookie(await authService.createSession(idToken, changes));
  } catch (error) {
    console.error("Failed to create session", error);
    return { error: "Couldn't sign you in. Please try again." };
  }
  redirect(safeRedirectPath(next));
}

export async function signOut() {
  await clearSessionCookie();
  redirect("/");
}

// A new password ends every session of the account, this one too. The browser has
// just signed in with it, so this device gets a new session and stays signed in.
export async function renewSession(idToken: string): Promise<{ error?: string }> {
  if (!isIdToken(idToken)) return { error: "Invalid sign-in request." };
  try {
    await setSessionCookie(await authService.createSession(idToken));
    return {};
  } catch (error) {
    console.error("Failed to renew the session", error);
    return { error: "Couldn't sign you in. Please try again." };
  }
}

export async function updateProfile(_prev: SaveProfileState, formData: FormData): Promise<SaveProfileState> {
  const user = await requireUser();
  const { changes, ...problem } = parseProfile(formData, readerDay(user));
  if (!changes) return problem;
  try {
    await authService.updateProfile(user.id, changes);
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
  // The sidebar, on every page, shows the name and photo.
  revalidatePath("/", "layout");
  return { saved: true };
}

// Sent by the app's layout when the browser is in another timezone than the one stored
// (F35). A bad one is ignored: the reader didn't type it.
export async function saveTimeZone(value: unknown): Promise<void> {
  const user = await requireUser();
  const timeZone = parseTimeZone(value);
  if (!timeZone || timeZone === user.timeZone) return;
  await authService.saveTimeZone(user.id, timeZone);
  // What's on the page was worked out for the day it was in the other one.
  revalidatePath("/", "layout");
}

export async function createApiToken(
  _prev: CreateTokenState,
  formData: FormData,
): Promise<CreateTokenState> {
  const user = await requireUser();
  const name = formData.get("name");
  try {
    const token = await authService.createApiToken(user.id, typeof name === "string" ? name : "");
    revalidatePath("/settings");
    return { token };
  } catch (error) {
    if (error instanceof DomainError) return { error: error.message };
    throw error;
  }
}

export async function revokeApiToken(formData: FormData) {
  const user = await requireUser();
  const tokenId = formData.get("tokenId");
  if (typeof tokenId !== "string") return;
  await authService.revokeApiToken(user.id, tokenId);
  revalidatePath("/settings");
}
