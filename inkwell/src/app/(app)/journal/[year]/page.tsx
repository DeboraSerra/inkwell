import { Journal } from "@/components/pages/journal";
import { requireUser } from "@/server/auth/auth.guard";
import { getDashboardYears } from "@/server/stats/stats.service";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
}: Readonly<{ params: Promise<{ year: string }> }>): Promise<Metadata> {
  return { title: `Journal ${(await params).year} · Inkwell` };
}

export default async function JournalPage({
  params,
}: Readonly<{ params: Promise<{ year: string }> }>) {
  const [user, { year }] = await Promise.all([requireUser(), params]);
  const known = (await getDashboardYears(user.id)).find((option) => String(option) === year);
  if (!known) notFound();
  return <Journal year={known} />;
}
