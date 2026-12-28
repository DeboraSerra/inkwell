// Two months whose books are against each other, the earlier first.
export type MatrixPair = readonly [number, number];

// The month whose book the reader liked more of a pair.
export type MatrixChoice = { pair: MatrixPair; winner: number };

// Where a month's book stands. Books that can't be told apart share a place.
export type MatrixPlace = { month: number; wins: number; place: number };
