import { FORMAT_LABELS } from "@/components/common/formats";
import type { BookFormat } from "@/generated/prisma/enums";
import type { LengthChoice, LibrarianQuestion, Mood, SeriesChoice } from "@/types/librarian.type";

export const QUESTION_TEXT: Record<LibrarianQuestion, string> = {
  mood: "What are you in the mood for?",
  genre: "Which genre?",
  trope: "Any trope in particular?",
  length: "Something long or something fast?",
  format: "How do you want to read it?",
  series: "A series or a standalone?",
};

const MOOD_LABELS: Record<Mood, string> = {
  COZY: "Cozy",
  FUNNY: "Funny",
  ROMANTIC: "Romantic",
  DARK: "Dark or tense",
  MAGICAL: "Magical",
  EMOTIONAL: "Emotional",
};

const LENGTH_CHOICE_LABELS: Record<LengthChoice, string> = {
  FAST: "Something fast",
  MEDIUM: "Something in between",
  LONG: "Something long",
};

const SERIES_LABELS: Record<SeriesChoice, string> = { SERIES: "Part of a series", STANDALONE: "A standalone" };

// An answer as the reader sees it. Genres and tropes are their own names.
export function answerLabel(question: LibrarianQuestion, answer: string) {
  switch (question) {
    case "mood":
      return MOOD_LABELS[answer as Mood];
    case "length":
      return LENGTH_CHOICE_LABELS[answer as LengthChoice];
    case "format":
      return FORMAT_LABELS[answer as BookFormat].title;
    case "series":
      return SERIES_LABELS[answer as SeriesChoice];
    default:
      return answer;
  }
}
