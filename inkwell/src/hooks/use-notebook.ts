import { notebookContext } from "@/components/contexts/NotebookContext";
import { useContext } from "react";

export const useNotebook = () => useContext(notebookContext);
