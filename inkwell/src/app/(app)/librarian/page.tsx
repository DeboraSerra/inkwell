import { Librarian } from "@/components/pages/librarian";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Librarian · Inkwell",
  description: "Let the Librarian pick your next book from your TBR.",
};

export default function LibrarianPage() {
  return <Librarian />;
}
