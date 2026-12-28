import "server-only";
import { cookies, headers } from "next/headers";
import { userAgent } from "next/server";

export const NOTEBOOK_WIDTH_COOKIE = "notebookWidth";

// Whether the reader's notebook has two pages side by side, which decides how much
// fits on a page. The browser says so once it has measured it (use-notebook-width.ts);
// until then a phone is taken to have one.
export async function isNotebookWide(): Promise<boolean> {
  const known = (await cookies()).get(NOTEBOOK_WIDTH_COOKIE)?.value;
  if (known === "wide" || known === "narrow") return known === "wide";
  return userAgent({ headers: await headers() }).device.type !== "mobile";
}
