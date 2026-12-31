"use client";

import { BookCover } from "@/components/common/BookCover";
import { PartialDateField } from "@/components/common/FormFields/PartialDateField";
import { StatusField } from "@/components/common/FormFields/StatusField";
import { TextField } from "@/components/common/FormFields/TextField";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldGroup } from "@/components/ui/field";
import { ReadingStatus } from "@/generated/prisma/enums";
import { todayValues } from "@/lib/date-input";
import { applyIsbnFormat } from "@/lib/isbn-input";
import { formatIsbn } from "@/server/books/isbn";
import { splitAudioLength } from "@/server/library/audio-length.rules";
import {
  addBookByIsbn,
  addManualBook,
  addSearchBook,
} from "@/server/library/library.controller";
import type {
  BookFormBook,
  BookFormResult,
  IsbnPreview,
} from "@/types/books.type";
import type { ManualBookValues, ReadingState } from "@/types/library.type";
import type { TopicLists } from "@/types/shelf.type";
import { Loader } from "lucide-react";
import {
  type ChangeEvent,
  type ReactNode,
  type SubmitEvent,
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { toast } from "../../../ui/toast";
import {
  actionSubmit,
  previewBook,
  PreviewHeader,
  previewHidden,
  replacingDocument,
} from "./BookPreview";
import { CloseMatchDialog } from "./CloseMatchDialog";
import { FormatsField } from "./FormatsField";
import { IsbnLookupField } from "@/components/common/FormFields/IsbnLookupField";
import { TitleSearchField } from "@/components/common/FormFields/TitleSearchField";
import { TopicsField } from "./TopicsField";

const REQUIRED_FIELDS = [
  { name: "title", label: "Title" },
  { name: "authors", label: "Authors" },
];

// Wishlist and TBR are both "not started", which the status field shows as empty.
const formStatus = (status?: ReadingStatus) =>
  !status ||
  status === ReadingStatus.WISHLIST ||
  status === ReadingStatus.TO_READ
    ? ""
    : status;

// The book's details as the form's starting values.
const bookFormValues = (book?: BookFormBook): ManualBookValues | undefined =>
  book && {
    title: book.title,
    subtitle: book.subtitle ?? "",
    authors: book.authors.join("; "),
    coverUrl: book.coverUrl ?? "",
    pageCount: book.pageCount?.toString() ?? "",
    isbn: book.isbn13 ? formatIsbn(book.isbn13) : "",
    formats: book.formats ?? [],
    status: formStatus(book.status),
    ...splitAudioLength(book.audioMinutes),
    ...book.readDates,
    ...book.acquiredValues,
  };

const manualAdd = actionSubmit(addManualBook);
const isbnAdd = actionSubmit(addBookByIsbn);
const searchAdd = actionSubmit(addSearchBook);

// The one book form: adding by hand, by ISBN or by search on /books/new, and
// editing a shelf book.
// - `book` fills every field. `defaultIsbn` fills the ISBN of a blank form.
// - `canEdit` false locks the catalog's title, subtitle and ISBN (disabled
//   fields aren't sent); the reader's own authors, pages and cover stay
//   editable, and only then are title and authors required.
// - `submit` saves it. It's called from the submit handler rather than as a
//   form action, which React would reset, losing what was typed on an error.
// - `hidden` adds fields the server needs, such as the ISBN or search record.
// - `editing` is the book being edited, for its reads; `formId` lets a dialog's
//   own button submit, and leaves out the form's.
// - `addFormatsOnly` is a book already in the library: its details show
//   locked, without the status, and only formats and the acquired date can
//   be added to it.
// - `header` goes above the fields, such as a looked-up book's cover.
// - `topics` (the curated lists) shows the reader's genre, trope and tags
//   pickers; only the shelf's edit dialog passes it, since a new book gets
//   them from the AI.
// - `lookups` turns on the ISBN lookup and scanning, and the search in the
//   title (only on /books/new). A found book fills the form with the catalog's
//   details locked, and is added by its ISBN or search record; "Not this
//   book" goes back to a blank form with the typed ISBN and title kept.
// - A found book that is one of the reader's own documents replaces it; one
//   that only may be asks first, in CloseMatchDialog (8.3b).
const foundLabel = ({ title, authors }: IsbnPreview) =>
  authors.length > 0
    ? `Found ${title} by ${authors.join(", ")}`
    : `Found ${title}`;

export default function AddBookForm({
  defaultIsbn,
  book,
  canEdit = true,
  submit = manualAdd,
  hidden = {},
  editing,
  formId,
  submitLabel = "Add book",
  addFormatsOnly = false,
  header,
  lookups = false,
  topics,
  onDone,
  onPendingChange,
}: Readonly<{
  defaultIsbn?: string;
  book?: BookFormBook;
  canEdit?: boolean;
  submit?: (formData: FormData) => Promise<BookFormResult>;
  hidden?: Record<string, string>;
  editing?: ReadingState;
  formId?: string;
  submitLabel?: string;
  addFormatsOnly?: boolean;
  header?: ReactNode;
  lookups?: boolean;
  topics?: TopicLists;
  onDone?: () => void;
  onPendingChange?: (pending: boolean) => void;
}>) {
  // Unique per form: the add page keeps several forms mounted at once.
  const uid = useId();
  // The book the ISBN lookup or title search found, which stands in for the
  // props below.
  const [found, setFound] = useState<IsbnPreview | null>(null);
  // The ISBN and title a blank form starts from, kept by "Not this book".
  const [isbnDraft, setIsbnDraft] = useState(defaultIsbn);
  const [titleDraft, setTitleDraft] = useState("");
  const preview = lookups ? found : null;
  const formBook = preview ? previewBook(preview) : book;
  const formCanEdit = preview ? false : canEdit;
  const formAddFormatsOnly = preview
    ? Boolean(preview.inLibrary)
    : addFormatsOnly;
  // A search result is added by its record, a looked-up ISBN by the ISBN.
  const lookupAdd = preview?.ref ? searchAdd : isbnAdd;
  const formSubmit = preview ? lookupAdd : submit;
  const formHidden = preview ? previewHidden(preview) : hidden;
  const inLibraryLabel = preview?.replaces ? "Replace document" : "Add formats";
  const formSubmitLabel = preview?.inLibrary ? inLibraryLabel : submitLabel;
  const values = bookFormValues(formBook);
  // Remounting after a successful add, or when a looked-up book comes or
  // goes, clears the form, checkboxes included: Base UI checkboxes keep their
  // own state.
  const [submission, setSubmission] = useState(0);
  const [lookupCount, setLookupCount] = useState(0);
  const [isPending, startTransition] = useTransition();
  const [missing, setMissing] = useState<string[]>([]);
  // Whether a format is ticked, reported by FormatsField.
  const [owned, setOwned] = useState(Boolean(book?.formats?.length));
  // The cover field is uncontrolled, so what's typed is kept here for the
  // cover shown next to it.
  const [coverUrl, setCoverUrl] = useState(values?.coverUrl ?? "");
  const required = formCanEdit && !formAddFormatsOnly ? REQUIRED_FIELDS : [];
  // The catalog's title, subtitle and ISBN; and for a book already in the
  // library, the reader's details too, which adding again doesn't change.
  const lockCatalog = !formCanEdit || formAddFormatsOnly;
  const lockReader = formAddFormatsOnly;

  // Starts the form again from `next` (a found book, or none).
  const resetLookup = (next: IsbnPreview | null) => {
    setFound(next);
    setLookupCount((count) => count + 1);
    setCoverUrl(next?.coverUrl ?? "");
    setOwned(false);
    setMissing([]);
  };

  const handleIsbnFound = (next: IsbnPreview, isbn: string) => {
    setIsbnDraft(isbn);
    resetLookup(next);
  };

  const handleTitleFound = (next: IsbnPreview, title: string) => {
    setTitleDraft(title);
    resetLookup(next);
  };

  // A lookup remounts the form, and the field or result that had focus goes
  // with it: focus moves to the found book, so a screen reader reads which one
  // it is, or back to the ISBN when "Not this book" empties the form.
  const previewRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (lookupCount === 0) return;
    if (previewRef.current) previewRef.current.focus();
    else document.getElementById(`${uid}-isbn`)?.focus();
  }, [lookupCount, uid]);

  useEffect(() => {
    onPendingChange?.(isPending);
  }, [isPending, onPendingChange]);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const empty = required.filter(({ name }) => {
      const value = formData.get(name);
      return typeof value !== "string" || !value.trim();
    });
    setMissing(empty.map(({ name }) => name));
    if (empty.length > 0) {
      for (const { label } of empty) {
        toast.add({ description: `${label} is required.`, type: "error" });
      }
      const firstEmpty = form.elements.namedItem(empty[0].name);
      if (firstEmpty instanceof HTMLElement) firstEmpty.focus();
      return;
    }

    startTransition(async () => {
      const result = await formSubmit(formData);
      if (result.error) toast.add({ description: result.error, type: "error" });
      if (!result.ok) return;
      if (result.message) toast.add({ description: result.message });
      // A new add starts empty; an edit closes instead.
      if (!editing) {
        setSubmission((count) => count + 1);
        setFound(null);
        setIsbnDraft(defaultIsbn);
        setTitleDraft("");
        setCoverUrl(bookFormValues(book)?.coverUrl ?? "");
      }
      onDone?.();
    });
  };

  const handleChange = (event: ChangeEvent<HTMLFormElement>) => {
    const name = event.target.getAttribute("name");
    setMissing((current) => current.filter((field) => field !== name));
    if (name === "isbn" && event.target instanceof HTMLInputElement) {
      applyIsbnFormat(event.target);
    }
    if (name === "coverUrl" && event.target instanceof HTMLInputElement) {
      setCoverUrl(event.target.value.trim());
    }
  };

  const formats = (
    <FormatsField
      defaultValues={values?.formats}
      owned={formAddFormatsOnly ? values?.formats : undefined}
      audioLength={values}
      withLength={!formAddFormatsOnly}
      onOwnedChange={setOwned}
    />
  );
  // When you got it, if you remember: a year alone is fine. Only an owned
  // book was acquired, so this shows once a format is ticked. Adding a book
  // with no stored date starts it at today (8.2h); it mounts with the first
  // format, so ticking another keeps what the reader typed or cleared. Edits
  // show only what's stored.
  const storedAcquired = Boolean(values?.acquiredYear);
  const acquired = owned && (
    <PartialDateField
      name='acquired'
      legend='Acquired'
      values={
        editing || storedAcquired
          ? {
              acquiredDay: values?.acquiredDay,
              acquiredMonth: values?.acquiredMonth,
              acquiredYear: values?.acquiredYear,
            }
          : todayValues("acquired")
      }
    />
  );
  const submitButton = !formId && (
    <Field orientation='horizontal' className='flex justify-end'>
      <Button type='submit' size='lg' disabled={isPending}>
        {isPending ? <Loader className='spin-in' /> : formSubmitLabel}
      </Button>
    </Field>
  );

  const closeDocuments = preview?.closeDocuments;
  return (
    <form
      key={`${submission}-${lookupCount}`}
      id={formId}
      onSubmit={handleSubmit}
      onChange={handleChange}
      noValidate
      className='max-w-200'
    >
      {Object.entries(formHidden).map(([name, value]) => (
        <input key={name} type='hidden' name={name} value={value} />
      ))}
      <FieldGroup>
        {preview ? (
          <section
            ref={previewRef}
            tabIndex={-1}
            // Says which book was found when focus lands here.
            aria-label={foundLabel(preview)}
            className='flex flex-col justify-between gap-2 rounded-md focus-ring'
          >
            <PreviewHeader preview={preview} />
            <Button
              type='button'
              variant='outline'
              onClick={() => resetLookup(null)}
              className='self-end'
            >
              Not this book
            </Button>
          </section>
        ) : (
          header
        )}
        {lookups && !preview ? (
          <IsbnLookupField
            id={`${uid}-isbn`}
            defaultValue={isbnDraft}
            onFound={handleIsbnFound}
          />
        ) : (
          <TextField
            name='isbn'
            id={`${uid}-isbn`}
            label='ISBN'
            defaultValue={values?.isbn ?? isbnDraft}
            disabled={lockCatalog}
          />
        )}
        <div className='flex gap-3'>
          <BookCover
            src={coverUrl}
            className='h-40 w-25'
            width={100}
            height={160}
          />
          <TextField
            name='coverUrl'
            id={`${uid}-coverUrl`}
            label='Cover image URL'
            defaultValue={values?.coverUrl}
            disabled={lockReader}
          />
        </div>
        {lookups && !preview ? (
          <TitleSearchField
            id={`${uid}-title`}
            defaultValue={titleDraft}
            invalid={missing.includes("title")}
            onFound={handleTitleFound}
          />
        ) : (
          <TextField
            name='title'
            id={`${uid}-title`}
            label='Title'
            required
            invalid={missing.includes("title")}
            defaultValue={values?.title}
            disabled={lockCatalog}
          />
        )}
        <TextField
          name='subtitle'
          id={`${uid}-subtitle`}
          label='Subtitle'
          defaultValue={values?.subtitle}
          disabled={lockCatalog}
          info={
            <div className='flex flex-col justify-start'>
              <p>
                A subtitle is the secondary line of a book’s title, usually the
                part that follows a colon on the cover. For example:
              </p>
              <p>
                <strong>Sapiens: A Brief History of Humankind</strong>
              </p>
              <ul className='list-disc list-inside'>
                <li>
                  <span>Title: Sapiens;</span>
                </li>
                <li>
                  <span>Subtitle: A Brief History of Humankind</span>
                </li>
              </ul>
            </div>
          }
        />
        {formBook?.publisher && (
          // The catalog's alone: shown for a found book, locked, never sent.
          <TextField
            name='publisher'
            id={`${uid}-publisher`}
            label='Publisher'
            defaultValue={formBook.publisher}
            disabled
          />
        )}
        <TextField
          name='authors'
          id={`${uid}-authors`}
          label='Authors'
          required
          invalid={missing.includes("authors")}
          hint='Separate several authors with a semicolon.'
          defaultValue={values?.authors}
          disabled={lockReader}
        />
        <TextField
          name='pageCount'
          id={`${uid}-pageCount`}
          label='Pages'
          inputMode='numeric'
          defaultValue={values?.pageCount}
          disabled={lockReader}
        />

        {formAddFormatsOnly ? (
          formats
        ) : (
          <div className='grid grid-cols-2 gap-5'>
            {formats}

            <StatusField
              values={values}
              current={editing}
              pastReads={editing ? book?.pastReads : undefined}
            />
          </div>
        )}

        {acquired}

        {topics && (
          <TopicsField
            topics={topics}
            genre={formBook?.genre}
            trope={formBook?.trope}
            tags={formBook?.tags}
          />
        )}

        {formAddFormatsOnly ? (
          <FieldDescription>
            Adding it again only adds the formats you tick, and the acquired
            date when it's earlier than the one you have.
          </FieldDescription>
        ) : (
          !formCanEdit && (
            <FieldDescription>
              Authors, cover, pages, genre, trope and tags only change for you.
              Leave authors, cover or pages empty to go back to the original.
            </FieldDescription>
          )
        )}

        {submitButton}
      </FieldGroup>
      {/* Drawn outside the form's element, so its choice is never sent. */}
      {preview && closeDocuments && (
        <CloseMatchDialog
          title={preview.title}
          documents={closeDocuments}
          onReplace={(document) =>
            resetLookup(replacingDocument(preview, document))
          }
          onClose={() => setFound({ ...preview, closeDocuments: undefined })}
        />
      )}
    </form>
  );
}
