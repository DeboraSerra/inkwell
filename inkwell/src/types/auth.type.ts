export type UserProfile = {
  id: string;
  email: string;
  name?: string | null;
  photoUrl?: string | null;
};

// What a reader can change about themselves. A field left out isn't changed, and
// null clears it.
export type ProfileChanges = {
  name?: string | null;
  photoUrl?: string | null;
  birthDate?: Date | null;
  timeZone?: string | null;
};

// `errors` are by the field that has one.
export type SaveProfileState = {
  saved?: boolean;
  error?: string;
  errors?: Partial<Record<keyof ProfileChanges, string>>;
};

export type CreateTokenState = { token?: string; error?: string };
