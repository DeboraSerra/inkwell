import type { LengthCategory } from "@/generated/prisma/enums";

// A place on the library's picture, in percentages of it.
type Spot = { left: number; top: number };

// What moves in one of the library's pictures (F32a): where its sky is, whose shape is
// `shape`, the stars that twinkle in it, in percentages of the sky, and its candles' wicks.
export type NightScene = { shape: string; sky: Spot & { width: number; height: number }; stars: readonly Spot[]; candles: readonly Spot[] };

// A shared catalog book as anyone can see it on the public home page (F32). Nothing in it
// says who has the book, nor how many readers do.
export type PublicBook = {
  id: string;
  title: string;
  authors: string[];
  coverUrl: string | null;
  pageCount: number | null;
  publishedYear: number | null;
  length: LengthCategory | null;
  genre: string | null;
  trope: string | null;
  tags: string[];
  description: string | null;
};

// How books are put on a shelf: standing, leaning on the one before, with the cover facing
// out, or lying, alone or in a pile of two or three.
export type BookPose = "stand" | "lean" | "face" | "flat" | "pair" | "pile";

// The free part of a shelf, in the units the room was drawn in, and what goes there, from
// the wall it starts at.
export type FreeShelf = { y: number; from: number; to: number; wall: "left" | "right"; poses: readonly BookPose[] };

// A room's shelves, and what it takes to find a place on its picture: how high its middle
// is, and how wide and tall all of it is. Also the thinnest a book can be, to be tapped easily.
export type RoomShelves = { thinnest: number; middle: number; width: number; height: number; shelves: readonly FreeShelf[] };

// A book in its place, in the room's units: its shelf's height, its bottom left corner (`y` above
// the shelf), its size, and how many degrees it leans.
export type PlacedBook = { book: PublicBook; look: "spine" | "lying" | "cover"; shelf: number; x: number; y: number; width: number; height: number; lean: number };

// The closed journal's picture, its size, and where it goes on a room's picture: its top
// left corner and its share of the width, in percentages.
export type JournalPlace = {
  src: string;
  width: number;
  height: number;
  left: number;
  top: number;
  share: number;
  // The journal's corners in the picture, without the seat around it.
  outline: string;
  foot: JournalFoot;
};

// The side of the lying journal that faces the reader, in shares of its picture: its ends,
// where it rests and how thick it is. Then how the journal lies, in degrees.
export type JournalFoot = { left: number; right: number; bottom: number; thick: number; tilt: number; turn: number };

// Where a book was on its shelf, in the window: its middle, and its back's length and
// thickness, in pixels, and how it was turned. One facing out shows its cover.
export type ShelfSpot = { x: number; y: number; length: number; thickness: number; turn: number; isFacingOut: boolean };

// A book's size once out, in pixels, and the transforms of its way from the shelf to open,
// and of its cover's.
export type BookFlight = { width: number; height: number; depth: number; isOnePage: boolean; hasCardInCover: boolean; frames: string[]; coverFrames: string[] };

// A book of the made-up year in the public home page's journal (F32e).
export type ExampleBook = { title: string; author: string; pages: number; genre: string; cover: number | null };

// The same once read: its id is the book's and the read's, and its days are the year's, from 0.
export type ExampleRead = Omit<ExampleBook, "cover"> & { id: string; coverUrl: string | null; first: number; last: number };

// Something's place in the window, in pixels.
export type FlightBox = Readonly<{ left: number; top: number; width: number; height: number }>;
