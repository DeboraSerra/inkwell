// Validates the profile form. Kept out of the controller because everything
// exported from a "use server" file becomes a public endpoint. The email isn't
// read, so no request can change it.
import { z } from "zod";
import { DatePrecision } from "@/generated/prisma/enums";
import { parsePartialDate } from "@/server/library/partial-date.rules";
import type { ProfileChanges, SaveProfileState } from "@/types/auth.type";
import { ageOn, isPhotoUrl, isTimeZone, MAX_AGE, MIN_AGE } from "./profile.rules";

const MAX_NAME = 80;
const MAX_URL = 2048;
const INVALID_PHOTO = "Enter an image address that starts with https://.";

// Blank clears the field.
const orNull = (value: string) => value || null;

const name = z.string().trim().max(MAX_NAME, `Use up to ${MAX_NAME} characters.`).transform(orNull);

const photoUrl = z
  .string()
  .trim()
  .max(MAX_URL, `Use an address of up to ${MAX_URL} characters.`)
  .refine((value) => !value || isPhotoUrl(value), INVALID_PHOTO)
  .transform(orNull);

const timeZone = z
  .string()
  .trim()
  .max(64, "Choose a timezone from the list.")
  .refine((value) => !value || isTimeZone(value), "Choose a timezone from the list.")
  .transform(orNull);

// The browser's timezone, or null when it isn't one.
export const parseTimeZone = (value: unknown) => timeZone.safeParse(value).data ?? null;

function parseBirthDate(formData: FormData, now: Date): { value?: Date | null; error?: string } {
  const parts = [formData.get("birthDay"), formData.get("birthMonth"), formData.get("birthYear")];
  if (parts.every((part) => part === null)) return {};
  const [day, month, year] = parts.map((part) => (typeof part === "string" ? part : ""));
  const { value, error } = parsePartialDate("Birthday", { day, month, year }, now);
  if (error) return { error };
  if (!value) return { value: null };
  if (value.precision !== DatePrecision.DAY) return { error: "Birthday: enter the day, month and year." };
  const age = ageOn(value.date, now);
  if (age < MIN_AGE || age > MAX_AGE) return { error: `Birthday: the age must be from ${MIN_AGE} to ${MAX_AGE}.` };
  return { value: value.date };
}

const SIGN_UP_FIELDS = ["name", "birthDay", "birthMonth", "birthYear"];

// Only what "Create an account" asks for the profile, so the email and password
// typed beside it are never sent to the server.
export function signUpFields(formData: FormData) {
  const fields = new FormData();
  for (const field of SIGN_UP_FIELDS) {
    const value = formData.get(field);
    if (value !== null) fields.set(field, value);
  }
  return fields;
}

// Only the fields the form sent are changed.
export function parseProfile(formData: FormData, now = new Date()): SaveProfileState & { changes?: ProfileChanges } {
  const changes: ProfileChanges = {};
  const errors: SaveProfileState["errors"] = {};
  for (const [field, schema] of Object.entries({ name, photoUrl, timeZone })) {
    const key = field as "name" | "photoUrl" | "timeZone";
    const sent = formData.get(key);
    if (sent === null) continue;
    const parsed = schema.safeParse(sent);
    if (parsed.success) changes[key] = parsed.data;
    else errors[key] = parsed.error.issues[0]?.message;
  }
  const birthDate = parseBirthDate(formData, now);
  if (birthDate.error) errors.birthDate = birthDate.error;
  else if (birthDate.value !== undefined) changes.birthDate = birthDate.value;
  return Object.keys(errors).length ? { errors } : { changes };
}
