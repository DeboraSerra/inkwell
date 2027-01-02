import { buttonVariants } from "@/components/ui/button";
import type { PublicBook } from "@/types/welcome.type";
import Link from "next/link";
import { Library } from "./Library";
import { Room } from "./Room";

// What anyone sees at "/" before signing in (F32).
export const Welcome = ({ books }: Readonly<{ books: PublicBook[] }>) => (
  <Room
    actions={
      <>
        <Link href='/login' className={buttonVariants({ variant: "secondary" })}>
          Sign in
        </Link>
        <Link href='/login?new=1' className={buttonVariants()}>
          Create an account
        </Link>
      </>
    }
  >
    <Library books={books} />
  </Room>
);
