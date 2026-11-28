import type { Metadata } from "next";
import { Settings } from "@/components/pages/settings";

// Each page has its own title, so tabs and screen readers can tell them apart.
export const metadata: Metadata = { title: "Settings · Inkwell" };

export default async function SettingsPage({
  searchParams,
}: Readonly<{
  searchParams: Promise<{ tab?: string | string[] }>;
}>) {
  const { tab } = await searchParams;
  return <Settings tab={typeof tab === "string" ? tab : undefined} />;
}
