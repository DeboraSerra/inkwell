import { requireUser } from "@/server/auth/auth.guard";
import { ownerDisplayName } from "@/server/wishlist/wishlist.rules";
import { getWishlistShare } from "@/server/wishlist/wishlist.service";
import { Section } from "./Section";
import { WishlistShareSwitch } from "./WishlistShareSwitch";

export const Profile = async () => {
  const user = await requireUser();
  const token = await getWishlistShare(user.id);

  return (
    <div>
      {/* The name, or the email without its provider when there's none. */}
      <Section title={`Welcome, ${ownerDisplayName(user.name, user.email)}`} />
      <Section title='Wishlist' isLast>
        <WishlistShareSwitch token={token} />
      </Section>
    </div>
  );
};
