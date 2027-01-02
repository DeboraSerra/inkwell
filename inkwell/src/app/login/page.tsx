import type { Metadata } from "next";
import { Login } from "@/components/pages/login";
import { getCurrentUser } from "@/server/auth/auth.guard";
import type { LoginPageProps } from "@/types/ui.type";
import { redirect } from "next/navigation";

// Each page has its own title, so tabs and screen readers can tell them apart.
export async function generateMetadata({ searchParams }: LoginPageProps): Promise<Metadata> {
  const { new: isNew } = await searchParams;
  return { title: `${isNew ? "Create an account" : "Sign in"} · Inkwell` };
}

// "/login?new=1", from the public home page, starts on creating an account.
export default async function LoginPage({ searchParams }: LoginPageProps) {
  if (await getCurrentUser()) redirect("/");
  const { next, new: isNew } = await searchParams;

  return <Login next={next} isNew={Boolean(isNew)} />;
}
