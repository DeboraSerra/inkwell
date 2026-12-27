import { requireUser } from "@/server/auth/auth.guard";
import { getOpenGoals } from "@/server/goals/goal.service";
import { ownerDisplayName } from "@/server/wishlist/wishlist.rules";
import { getWishlistShare } from "@/server/wishlist/wishlist.service";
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
      {/* The name, or the email without its provider when there's none. */}
      <Section title={`Welcome, ${ownerDisplayName(user.name, user.email)}`} />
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
