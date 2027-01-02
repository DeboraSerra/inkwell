import type { GuideAnswer, GuideQuestion } from "@/types/reviews.type";

// The questions that lead to a rating, from the user's paper journal (11.2b). Its "Did I
// finish it?" is left out, since only finished books are rated. Ratings are in half stars.
export const RATING_QUESTIONS: Record<GuideQuestion, { text: string; answers: { text: string; leadsTo: GuideAnswer }[] }> = {
  likedAll: {
    text: "Did you like all of it?",
    answers: [
      { text: "Yes", leadsTo: 10 },
      { text: "No", leadsTo: "reread" },
    ],
  },
  reread: {
    text: "Would you reread it?",
    answers: [
      { text: "Yes", leadsTo: 8 },
      { text: "Maybe or no", leadsTo: "recommend" },
    ],
  },
  recommend: {
    text: "Would you recommend it?",
    answers: [
      { text: "Yes", leadsTo: 8 },
      { text: "Maybe", leadsTo: 6 },
      { text: "No", leadsTo: "likedSome" },
    ],
  },
  likedSome: {
    text: "Did you like some of it?",
    answers: [
      { text: "Yes", leadsTo: 4 },
      { text: "No", leadsTo: "stopped" },
    ],
  },
  stopped: {
    text: "Should you have stopped reading it?",
    answers: [
      { text: "No", leadsTo: 4 },
      { text: "Yes", leadsTo: 2 },
    ],
  },
};

export const FIRST_QUESTION: GuideQuestion = "likedAll";
