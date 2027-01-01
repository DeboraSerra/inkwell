import { exampleContext } from "@/components/contexts/ExampleContext";
import { useContext } from "react";

export const useIsExample = () => useContext(exampleContext);
