import { ratingOfferContext } from "@/components/contexts/RatingOfferContext";
import { useContext } from "react";

export const useOfferRating = () => useContext(ratingOfferContext);
