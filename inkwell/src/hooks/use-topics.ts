import { topicsContext } from "@/components/contexts/TopicsContext";
import { useContext } from "react";

export const useTopics = () => useContext(topicsContext);
