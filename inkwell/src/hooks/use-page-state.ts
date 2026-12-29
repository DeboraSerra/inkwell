import { pageStateContext } from "@/components/contexts/PageStateContext";
import { useContext } from "react";

export const usePageState = () => useContext(pageStateContext);
