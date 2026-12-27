import { booksContext } from "@/components/contexts/BooksContext";
import { useContext } from "react";

export const useBooksContext = () => {
  const context = useContext(booksContext);
  if (!context) {
    throw new Error("useBooksContext must be used within a BooksContext.");
  }
  return context;
};

// For components that only render once the shelf has loaded.
export const useLoadedShelf = () => {
  const { shelf, ...rest } = useBooksContext();
  if (!shelf) throw new Error("useLoadedShelf needs the shelf to have loaded.");
  return { shelf, ...rest };
};
