import { Welcome } from "@/components/pages/welcome";
import type { Metadata } from "next";

// Public (F32): the proxy shows it at "/" to anyone not signed in.
export const metadata: Metadata = { title: "Inkwell" };

export default function WelcomePage() {
  return <Welcome />;
}
