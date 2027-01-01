import type { ChallengeFormat } from "@/generated/prisma/enums";
import type { ChallengeCard, ChallengeSquare, CustomLimits } from "@/types/challenges.type";
import { BINGO_PROMPTS } from "./bingo.rules";

// The challenges a reader writes themself (F26). Pure functions with no I/O.

const NAME_MAX = 40;
const CUSTOM_PER_YEAR = 10;

// As much as each format has room for on the smallest page.
export const CUSTOM_LIMITS: Readonly<Record<ChallengeFormat, CustomLimits>> = {
  CHECKLIST: { prompts: 12, length: 60 },
  PHOTOS: { prompts: 12, length: 36 },
  STAMPS: { prompts: 12, length: 24 },
  TAGS: { prompts: 10, length: 40 },
  BINGO: { prompts: BINGO_PROMPTS, length: 24 },
};

export const onOneLine = (text: string) => text.replaceAll(/\s+/g, " ").trim();

const linesOf = (text: string) => text.split(/\r\n|\r|\n/);

// One on each line, as pasted from elsewhere. Blank lines are none.
export const customPrompts = (text: string) => linesOf(text).map(onOneLine).filter(Boolean);

// What's typed, with no more lines than the format takes: another line is refused, and of
// a longer list pasted in, the first ones are kept, without its blank lines. One written for
// a format that takes more can still be cut down.
export function limitLines(typed: string, before: string, most: number): string {
  const count = linesOf(typed).length;
  if (count <= most || count <= linesOf(before).length) return typed;
  if (typed.length <= before.length + 1) return before;
  return linesOf(typed).filter((line) => line.trim()).slice(0, most).join("\n");
}

export const isFullOfLines = (text: string, most: number) => linesOf(text).length >= most;

export function nameProblem(name: string): string | undefined {
  if (!name) return "Enter a name.";
  return name.length > NAME_MAX ? `Use at most ${NAME_MAX} characters.` : undefined;
}

// Why these can't be on the format's card, whatever else is still to be written.
export function promptsTooMuch(prompts: readonly string[], format: ChallengeFormat): string | undefined {
  const { prompts: most, length } = CUSTOM_LIMITS[format];
  if (prompts.length > most) return `This format takes ${most} prompts. You have ${prompts.length}.`;
  const long = prompts.findIndex((prompt) => prompt.length > length);
  return long < 0 ? undefined : `Prompt ${long + 1} is too long. Use at most ${length} characters.`;
}

// A bingo is only one with every square: a line with a blank could never be made.
export function promptsProblem(prompts: readonly string[], format: ChallengeFormat): string | undefined {
  if (prompts.length === 0) return "Write at least one prompt.";
  if (format === "BINGO" && prompts.length < BINGO_PROMPTS) return `A bingo needs ${BINGO_PROMPTS} prompts. You have ${prompts.length}.`;
  return promptsTooMuch(prompts, format);
}

// One at a time, as the bingo (asked by the user): another once those of the year are full.
export function canStartCustom(challenges: readonly Readonly<Pick<ChallengeCard, "kind"> & { squares: readonly ChallengeSquare[] }>[]) {
  const customs = challenges.filter(({ kind }) => kind === "CUSTOM");
  return customs.length < CUSTOM_PER_YEAR && customs.every(({ squares }) => squares.every(({ read }) => read));
}
