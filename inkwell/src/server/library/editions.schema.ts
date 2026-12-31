// Validates changes to a book's editions (F8). Kept out of the controller because everything
// exported from a "use server" file becomes a public endpoint.
import { z } from "zod";
import { BookFormat } from "@/generated/prisma/enums";
import { LANGUAGE_NAMES } from "@/server/books/language.rules";
import { isbnField, searchResultSchema } from "./isbn-book.schema";

const id = z.string().min(1).max(64);
const formats = z.array(z.enum(BookFormat)).max(10);

// Only how the edition was found: the server looks it up again itself.
const edition = z.union([searchResultSchema, z.object({ isbn: isbnField })]);

export const editionSchema = z.object({ userBookId: id, bookId: id });
export const makeMainSchema = editionSchema.extend({ keepEdits: z.boolean() });
export const updateEditionSchema = editionSchema.extend({
  formats,
  language: z
    .string()
    .refine((code) => LANGUAGE_NAMES.has(code))
    .nullable(),
});

export const previewEditionSchema = z.object({ userBookId: id, edition });
export const saveEditionSchema = previewEditionSchema.extend({
  change: z.discriminatedUnion("mode", [
    z.object({ mode: z.literal("REPLACE"), keepEdits: z.boolean() }),
    z.object({ mode: z.literal("ADD"), formats, main: z.boolean(), keepEdits: z.boolean() }),
  ]),
});
