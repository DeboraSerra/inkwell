import { Librarian } from "@/components/pages/librarian";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Librarian · Inkwell" };

export default function LibrarianPage() {
  return <Librarian />;
}
