// Pure checks for the reader's profile (Phase 10a).
export const MIN_AGE = 13;
export const MAX_AGE = 120;

// Whole years between two calendar dates, both held as UTC. Someone born on 29
// February turns a year older on 1 March in other years.
export function ageOn(birthDate: Date, today: Date) {
  const years = today.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthsPast = today.getUTCMonth() - birthDate.getUTCMonth();
  const hadBirthday = monthsPast > 0 || (monthsPast === 0 && today.getUTCDate() >= birthDate.getUTCDate());
  return hadBirthday ? years : years - 1;
}

// An IANA name. Intl also takes offsets like "+05:00", which don't follow
// daylight saving.
export function isTimeZone(name: string) {
  if (!/^[A-Za-z]/.test(name)) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: name });
    return true;
  } catch {
    return false;
  }
}

export function isPhotoUrl(value: string) {
  const url = URL.parse(value);
  return url?.protocol === "https:" && !url.username && !url.password;
}
