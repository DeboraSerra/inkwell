import { Dashboard } from "@/components/pages/dashboard";
import { EXTENSION_GUIDE_COOKIE, extensionStoreUrl, showsExtensionGuide } from "@/server/dashboard/extension-guide.rules";
import type { Metadata } from "next";
import { cookies } from "next/headers";

// Each page has its own title, so tabs and screen readers can tell them apart.
export const metadata: Metadata = { title: "Inkwell" };

export default async function Home() {
  const store = await cookies();
  return (
    <Dashboard
      showExtensionGuide={showsExtensionGuide(store.get(EXTENSION_GUIDE_COOKIE)?.value)}
      extensionUrl={extensionStoreUrl(process.env.NEXT_PUBLIC_EXTENSION_URL)}
    />
  );
}
