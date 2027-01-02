// A rating in half stars, from 1 to 10, as it's read out: "3 and a half stars".
export function ratingWords(rating: number | null) {
  if (rating === null) return "Not rated";
  if (rating === 1) return "Half a star";
  const whole = Math.floor(rating / 2);
  if (rating % 2) return `${whole} and a half stars`;
  return whole === 1 ? "1 star" : `${whole} stars`;
}

// What each number of peppers means, as in the user's paper journal.
export const SPICE_GUIDE = [
  "No spice, or only kisses",
  "More than kisses, with scenes that fade to black",
  "1 or more open door scenes, with few details",
  "1 or 2 open door scenes, with explicit details",
  "3 or more open door scenes, with explicit details, easy to skip",
  "3 or more open door scenes, with explicit details, hard to skip",
];

export function spiceWords(spice: number) {
  if (spice === 0) return "No spice";
  return spice === 1 ? "1 pepper of spice" : `${spice} peppers of spice`;
}
