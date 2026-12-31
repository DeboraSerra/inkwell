import { buttonVariants } from "@/components/ui/button";
import { cn } from "cn";
import Link from "next/link";
import { Library } from "./Library";

// What anyone sees at "/" before signing in (F32).
export const Welcome = () => (
  <main className='relative w-full'>
    <h1 className='sr-only'>Inkwell</h1>
    <Link href='/login' className={cn(buttonVariants(), "absolute top-4 right-4 z-10")}>
      Sign in
    </Link>
    <Library />
  </main>
);
