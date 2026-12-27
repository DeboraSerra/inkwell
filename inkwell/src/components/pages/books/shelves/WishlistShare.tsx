import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { wishlistPath } from "@/server/wishlist/wishlist.rules";
import { Share2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

// On the Wishlist shelf (8.2f): copies the public link, or opens settings,
// where it's turned on, while the wishlist is private.
export const WishlistShare = ({
  wishlistToken,
}: Readonly<{ wishlistToken: string | null }>) => {
  const router = useRouter();
  const isPublic = wishlistToken !== null;

  const copy = async () => {
    if (wishlistToken === null) return;
    // Read on click: the server, which renders this too, has no location.
    const link = `${globalThis.location.origin}${wishlistPath(wishlistToken)}`;
    try {
      await globalThis.navigator.clipboard.writeText(link);
      toast.add({ description: "Link copied." });
    } catch {
      toast.add({
        description: "Could not copy link. Please copy it manually.",
        actionProps: {
          children: "Open settings",
          onClick: () => {
            router.push("/settings");
          },
        },
        type: "error",
      });
    }
  };

  return (
    <Button
      variant='ghost'
      nativeButton={isPublic}
      render={isPublic ? undefined : <Link href='/settings' />}
      onClick={isPublic ? copy : undefined}
      className='text-sm focus-ring'
    >
      <Share2 size={16} aria-hidden='true' />
      Share wishlist
    </Button>
  );
};
