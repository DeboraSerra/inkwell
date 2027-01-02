import { Dashboard } from "@/components/pages/dashboard";
import type { Metadata } from "next";

// Each page has its own title, so tabs and screen readers can tell them apart.
export const metadata: Metadata = {
  title: "Dashboard · Inkwell",
  description: "What you're reading, your goals and your reading year so far.",
};

export default async function Home() {
  return <Dashboard />;
}
