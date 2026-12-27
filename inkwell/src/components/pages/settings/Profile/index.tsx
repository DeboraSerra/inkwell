import { requireUser } from "@/server/auth/auth.guard";
import { getOpenGoals } from "@/server/goals/goal.service";
import { getWishlistShare } from "@/server/wishlist/wishlist.service";
import { ProfileDetails } from "./Profile";
import { Section } from "./Section";
import { WishlistShareSwitch } from "./WishlistShareSwitch";
import { YearGoals } from "./YearGoals";

export const Profile = async () => {
  const user = await requireUser();
  const [token, years] = await Promise.all([
    getWishlistShare(user.id),
    getOpenGoals(user.id),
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
      <Section title='Reset password'>
        
      </Section>
      <Section title='Wishlist'>
        <WishlistShareSwitch token={token} />
      </Section>
      <Section title='Goals' isLast>
        {years.map(({ year, goals }) => (
          <YearGoals key={year} year={year} goals={goals} />
        ))}
      </Section>
    </div>
  );
};
