import { requireUser } from "@/server/auth/auth.guard";
import { hasPassword } from "@/server/auth/auth.service";
import { getOpenGoals } from "@/server/goals/goal.service";
import { getWishlistShare } from "@/server/wishlist/wishlist.service";
import { ProfileDetails } from "./Profile";
import { ResetPasswordForm } from "./ResetPasswordForm";
import { Section } from "./Section";
import { WishlistShareSwitch } from "./WishlistShareSwitch";
import { YearGoals } from "./YearGoals";

export const Profile = async () => {
  const user = await requireUser();
  const [token, years, canResetPassword] = await Promise.all([
    getWishlistShare(user.id),
    getOpenGoals(user.id),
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
      <Section title='Goals' isLast contentClassName="md:max-w-fit">
        {years.map(({ year, goals }) => (
          <YearGoals key={year} year={year} goals={goals} />
        ))}
      </Section>
    </div>
  );
};
