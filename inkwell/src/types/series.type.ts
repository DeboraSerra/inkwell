// A series as the reader writes it (11d1).
export type SeriesDetails = { name: string; bookCount: number };

// One tracked in a year's notebook.
export type TrackedSeries = SeriesDetails & { id: string };

// `field` is the one to correct. `page` is the page of the tracker it's on.
export type SaveSeriesResult = { error?: string; field?: "name" | "bookCount"; page?: number };

export type RemoveSeriesResult = { error?: string };

// What the page's dialog is for.
export type SeriesDialogState = { kind: "add" } | { kind: "edit" | "remove"; series: TrackedSeries };
