import type { AddIsbnBookState, BookChangeResult } from "./library.type";
import type { ShelfFilters, ShelfView } from "./shelf.type";
import type { ShelfType, UserType } from "./index";
import type { SearchResult } from "./books.type";

// An earlier finished read's date fields, sent as pastRead<n>StartedYear and
// so on. `id` is set for a read already saved, so its dates are corrected
// rather than added again.
export type PastReadSet = { key: string; id?: string; values?: Record<string, string> };

export type AddAction = (
  previous: AddIsbnBookState,
  formData: FormData,
) => Promise<AddIsbnBookState>;

export type BooksContextProps = {
  user: UserType;
  filters: ShelfFilters;
  // Null until the first load finishes. While a new load runs, the last shelf
  // stays, so the page doesn't flash empty.
  shelf: ShelfType | null;
  isLoading: boolean;
  // Loads the shelf again, after a change the view doesn't show (a move, an edit).
  refresh: () => void;
  // Shows this view, going to its shelf's address when the shelf changes.
  showShelf: (view: ShelfView) => void;
  // Sets the view a link to the shelf's address will open on, without navigating.
  prepareShelf: (view: ShelfView) => void;
  // Whether an earlier Inkwell page is in this tab's history, for Back buttons.
  canGoBack: boolean;
};

export type ChangedBook = NonNullable<BookChangeResult["book"]>;

export type SearchState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "results"; results: SearchResult[] }
  | { kind: "error"; message: string };

export type ShelfSelectionValue = {
  selected: string[];
  atLimit: boolean;
  isSelected: (id: string) => boolean;
  toggle: (id: string, checked: boolean) => void;
  select: (ids: string[]) => void;
  deselect: (ids: string[]) => void;
  clear: () => void;
};

export type LoginPageProps = Readonly<{ searchParams: Promise<{ next?: string; new?: string }> }>;

export type SignInMode = "signIn" | "signUp" | "reset";

// The part of the Barcode Detection API the scanner uses, whether the
// browser's own or the `barcode-detector` package's.
export type BarcodeReader = { detect(image: HTMLCanvasElement): Promise<{ rawValue: string }[]> };

// How the ISBN lookup's last book was scanned: from a photo, or the live camera.
export type ScanMethod = "photo" | "live";

// What a book's own page does after useBookActions changes or removes the book.
export type BookActionsOptions = { onChanged?: () => void; onRemoved?: () => void };

// What's typed in the "Track progress" form, by field name.
export type ProgressText = Record<
  "value" | "hours" | "minutes" | "totalPages" | "audioHours" | "audioMinutes",
  string
>;

export type ProfileDetailsProps = Pick<UserType, "name" | "email" | "photoUrl" | "birthDate" | "timeZone">;

// What went wrong with a password reset, by field or for the whole form.
export type ResetPasswordErrors = { current?: string; next?: string; repeat?: string; form?: string };
