import { Button } from "@/components/ui/button";
import { journalPath } from "@/lib/journal-pages";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";

// From a challenge's page straight back to the list of them, however many pages away,
// in the page's bottom left corner (asked by the user).
export const AllChallenges = ({ year }: Readonly<{ year: number }>) => (
  <Button
    variant='link'
    size='sm'
    nativeButton={false}
    render={<Link href={journalPath(year, "challenges")} scroll={false} />}
    className='absolute bottom-0 left-1 h-6 px-1.5 font-hand text-base font-normal @4xl:bottom-1 @4xl:left-2 @4xl:text-lg'
  >
    <ChevronLeft aria-hidden />
    All challenges
  </Button>
);
