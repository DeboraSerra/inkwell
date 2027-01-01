import "server-only";
import { findTopicIds } from "@/server/books/book.service";
import { tagSearchText } from "@/server/books/dedupe";
import type { TopicChoice, TopicRows } from "@/types/library.type";
import type { Tx } from "@/types/server.type";
import { catalogTopics, shownTopics, topicEdits } from "./book-topics.rules";

// A reader's genre, trope and tags, stored only where they differ from what the
// catalog shows (topicEdits). Names are checked against the curated lists.
export async function readerTopicFields(topics: TopicChoice, book: TopicRows, tx: Tx) {
  const catalog = shownTopics(
    { genre: null, genreEdited: false, trope: null, tropeEdited: false, tags: [], tagsEdited: false },
    catalogTopics(book),
  );
  const edits = topicEdits(topics, catalog);
  const { genreId, tropeId } = await findTopicIds({ genre: edits.genre.name, trope: edits.trope.name }, tx);
  return {
    genreId,
    genreEdited: edits.genre.edited,
    tropeId,
    tropeEdited: edits.trope.edited,
    tags: edits.tags.tags,
    tagsEdited: edits.tags.edited,
    tagSearch: tagSearchText(edits.tags.tags),
  };
}
