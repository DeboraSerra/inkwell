import type { SearchState } from "@/types/ui.type";
import { useEffect, useState } from "react";

const DEBOUNCE_MS = 400;
const MIN_QUERY_LENGTH = 3;

// Searches as the reader types: after a pause, from 3 characters, and
// cancelling the previous search when a new one starts.
export function useBookSearch(query: string) {
  const [state, setState] = useState<SearchState>({ kind: "idle" });

  useEffect(() => {
    const text = query.trim();
    if (text.length < MIN_QUERY_LENGTH) {
      setState({ kind: "idle" });
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState({ kind: "loading" });
      try {
        const response = await fetch(
          `/api/books/search?${new URLSearchParams({ q: text })}`,
          { signal: controller.signal },
        );
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          setState({
            kind: "error",
            message: body.error ?? "The search didn't work. Try again.",
          });
          return;
        }
        setState({ kind: "results", results: body.results ?? [] });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setState({
          kind: "error",
          message: "The search didn't work. Check your connection and try again.",
        });
      }
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return state;
}
