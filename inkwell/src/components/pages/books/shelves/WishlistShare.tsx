import { Button } from "@/components/ui/button";
import { Share2 } from "lucide-react";
import Link from "next/link";

// On the Wishlist shelf (8.2f): opens settings, where the public link is
// turned on or off, worded for what the reader can do next.
export const WishlistShare = ({ isPublic }: Readonly<{ isPublic: boolean }>) => (
  <Button variant='ghost' render={<Link href='/settings' />} className='text-sm focus-ring'>
    <Share2 size={16} aria-hidden='true' />
    {isPublic ? "Make wishlist private" : "Share your wishlist"}
  </Button>
);
