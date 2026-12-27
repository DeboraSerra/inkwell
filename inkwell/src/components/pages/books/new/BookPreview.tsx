"use client";

import { SHELVES, shelfPath } from "@/server/library/shelf-filters";
import { LIST_NAMES } from "@/server/library/status.rules";
import type {
  BookFormBook,
  BookFormResult,
  IsbnPreview,
  ReplaceableDocument,
} from "@/types/books.type";
import Link from "next/link";
import type { AddAction } from "@/types/ui.type";
import { useBooksContext } from "@/hooks/use-books-context";

// A book found by the form's ISBN lookup or title search, as the form's
// starting point.

// Above the form's fields: whether the reader has the book already. No cover:
// the user removed it from the top of the form.
export function PreviewHeader({ preview }: Readonly<{ preview: IsbnPreview }>) {
  const { prepareShelf } = useBooksContext();
  const inLibrary = preview.inLibrary;
  const shelf =
    inLibrary && SHELVES.find(({ status }) => status === inLibrary.status);

  const replaces = preview.replaces;
  if (replaces && shelf) {
    return (
      <p className='min-w-0 text-sm wrap-anywhere'>
        This replaces your document “{replaces.title}” with the public book.
      </p>
    );
  }

  return (
    <div className='flex gap-2'>
      {shelf && (
        <p className='text-sm'>
          Already in your library, on {LIST_NAMES[shelf.status]}.{" "}
          <Link
            href={shelfPath(shelf.slug)}
            // Opens the shelf clear of any search or filters left on it.
            onClick={() => prepareShelf({ shelf: shelf.slug, formats: [], search: "" })}
            className='underline'
          >
            View the shelf
          </Link>
        </p>
      )}
    </div>
  );
}

// The previewed book as the form's starting point. Its title, subtitle and
// ISBN are the catalog's, so the form shows them locked.
export const previewBook = (preview: IsbnPreview): BookFormBook => ({
  title: preview.title,
  subtitle: preview.subtitle,
  authors: preview.authors,
  coverUrl: preview.coverUrl,
  pageCount: preview.pageCount,
  isbn13: preview.isbn13,
  publisher: preview.publisher,
  // Already in the library: the formats the reader owns, shown ticked.
  formats: preview.inLibrary?.formats,
  acquiredValues: preview.inLibrary?.acquiredValues,
});

// Only the ISBN, or the provider's record id, identifies the book: the server
// looks it up again itself. With it goes the document it replaces, if any.
export const previewHidden = ({ ref, isbn13, replaces }: IsbnPreview): Record<string, string> => ({
  ...(ref ? { source: ref.source, sourceId: ref.sourceId } : { isbn: isbn13 ?? "" }),
  ...(replaces && { documentId: replaces.id }),
});

// The preview once the reader says a close match is the same book.
export const replacingDocument = (preview: IsbnPreview, document: ReplaceableDocument): IsbnPreview => ({
  ...preview,
  replaces: document,
  inLibrary: document.copy,
  closeDocuments: undefined,
});

// An add action as the book form's `submit`.
export const actionSubmit =
  (action: AddAction) =>
  async (formData: FormData): Promise<BookFormResult> => {
    const { error, message } = await action({}, formData);
    return { ok: !error, error, message };
  };
