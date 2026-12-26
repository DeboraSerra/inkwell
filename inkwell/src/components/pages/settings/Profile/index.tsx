import { GoalForm } from "@/components/common/GoalForm";
import { requireUser } from "@/server/auth/auth.guard";
import { getYearlyGoal } from "@/server/goals/goal.service";
import { ownerDisplayName } from "@/server/wishlist/wishlist.rules";
import { getWishlistShare } from "@/server/wishlist/wishlist.service";
import { Section } from "./Section";
import { WishlistShareSwitch } from "./WishlistShareSwitch";

export const Profile = async () => {
  const user = await requireUser();
  const [token, { year, target }] = await Promise.all([
    getWishlistShare(user.id),
    getYearlyGoal(user.id),
  ]);

  return (
    <div>
      {/* The name, or the email without its provider when there's none. */}
      <Section title={`Welcome, ${ownerDisplayName(user.name, user.email)}`} />
      <Section title='Wishlist'>
        <WishlistShareSwitch token={token} />
      </Section>
      <Section title='Reading goal' isLast>
        <GoalForm year={year} goal={target} />
      </Section>
    </div>
  );
};
