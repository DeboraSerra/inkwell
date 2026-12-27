import { requireUser } from "@/server/auth/auth.guard";
import { hasPassword } from "@/server/auth/auth.service";
import { getWishlistShare } from "@/server/wishlist/wishlist.service";
import { Section } from "../Section";
import { ProfileDetails } from "./Profile";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { WishlistShareSwitch } from "./WishlistShareSwitch";

export const Profile = async () => {
  const user = await requireUser();
  const [token, canResetPassword] = await Promise.all([
    getWishlistShare(user.id),
    hasPassword(user.id),
  ]);

  return (
    <div>
      <ProfileDetails
        name={user.name}
        email={user.email}
        photoUrl={user.photoUrl}
        birthDate={user.birthDate}
        timeZone={user.timeZone}
      />
      {/* An account that only signs in with Google has no password. */}
      {canResetPassword && (
        <Section title='Reset password' contentClassName='md:max-w-[50%]'>
          <ResetPasswordForm email={user.email} />
        </Section>
      )}
      <Section title='Wishlist'>
        <WishlistShareSwitch token={token} />
      </Section>
    </div>
  );
};
