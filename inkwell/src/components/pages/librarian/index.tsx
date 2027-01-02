import { requireUser } from "@/server/auth/auth.guard";
import { hasSquaresToFill } from "@/server/challenges/challenge.service";
import { getTbrTraits } from "@/server/librarian/librarian.service";
import { Dice } from "./Dice";
import { Picks } from "./Picks";

// The Librarian (Phase 9g): picks one book to read next from the reader's TBR.
export const Librarian = async () => {
  const user = await requireUser();
  const [traits, hasChallenges] = await Promise.all([getTbrTraits(user.id), hasSquaresToFill(user.id)]);
  return (
    <div className='flex max-w-3xl flex-col gap-6'>
      <header className='flex flex-col gap-1'>
        <h1 className='text-2xl font-semibold'>Librarian</h1>
        <p className='text-muted-foreground'>Can&apos;t decide what to read next? Let the Librarian pick from your TBR.</p>
      </header>
      <Picks books={traits} hasChallenges={hasChallenges} />
      <Dice count={traits.length} />
    </div>
  );
};
