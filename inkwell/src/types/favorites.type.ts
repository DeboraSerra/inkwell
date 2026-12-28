import type { FinishedBook } from "./stats.type";

// The read picked for a month, from 1, as stored.
export type MonthPick = { month: number; readId: string };

// A month's book, and those finished in it to choose from.
export type MonthFavorite = { month: number; pick: FinishedBook | null; books: FinishedBook[] };

export type PickMonthResult = { error?: string };
