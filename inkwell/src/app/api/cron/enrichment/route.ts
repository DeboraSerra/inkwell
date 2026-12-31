import { isCronRequest } from "@/server/auth/auth.guard";
import { fillMissingPublishers } from "@/server/books/publisher.service";
import { runEnrichmentCron } from "@/server/enrichment/enrichment.service";

// Collecting a large batch writes a row or two per book.
export const maxDuration = 300;

// Run once a day by a Vercel Schedule (vercel.json): collects ended enrichment
// batches, then sends the backlog as a new one. Then it finds publishers for the journal's
// tracker (F27), last since it can take minutes.
export async function GET(request: Request) {
  if (!isCronRequest(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const enrichment = await runEnrichmentCron();
  return Response.json({ ...enrichment, publishers: await fillMissingPublishers() });
}
