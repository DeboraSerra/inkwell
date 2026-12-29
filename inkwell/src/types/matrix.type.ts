import type { FinishedBook } from "./stats.type";

// Two months whose books are against each other, the earlier first.
export type MatrixPair = readonly [number, number];

// The month whose book the reader liked more of a pair.
export type MatrixChoice = { pair: MatrixPair; winner: number };

// Where a month's book stands. Books that can't be told apart share a place.
export type MatrixPlace = { month: number; wins: number; place: number };

// The two reads of a pair in the order of their ids, and which was liked more, as stored.
export type StoredMatrixChoice = { firstReadId: string; secondReadId: string; isFirstLiked: boolean };

// A month with its book.
export type MatrixBook = { month: number; book: FinishedBook };

// The year's matrix. `available` are the months with a finished book to pick from, whether
// or not one is picked, and `places` are from first to last.
export type Matrix = { available: number[]; books: MatrixBook[]; choices: MatrixChoice[]; places: MatrixPlace[] };

export type ChooseBookResult = { error?: string };

// A year's favorite, the winner of its matrix, with the reader's own details over the catalog's.
export type YearFavorite = { year: number; id: string; title: string; authors: string[]; coverUrl: string | null; genre: string | null; trope: string | null };
