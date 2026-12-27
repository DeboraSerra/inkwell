import { shelfSelection } from "@/components/contexts/ShelfSelectionContext";
import { useContext } from "react";

export const useShelfSelection = () => {
  const context = useContext(shelfSelection);
  if (!context) {
    throw new Error("useShelfSelection must be used within a ShelfSelectionProvider.");
  }
  return context;
};

// Null outside a shelf (a book's own page), where nothing can be selected.
export const useOptionalShelfSelection = () => useContext(shelfSelection);
