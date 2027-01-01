import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import { getSectionChoices } from "@/server/dashboard/dashboard.service";
import { getOpenGoals } from "@/server/goals/goal.service";
import { Section } from "../Section";
import { AvailableStats } from "./AvailableStats";
import { YearGoals } from "./YearGoals";

export const Dashboard = async () => {
  const user = await requireUser();
  const [years, choices] = await Promise.all([
    getOpenGoals(user.id, readerDay(user)),
    getSectionChoices(user.id),
  ]);

  return (
    <div>
      <Section title='Goals' contentClassName='md:max-w-fit'>
        {years.map(({ year, goals }) => (
          <YearGoals key={year} year={year} goals={goals} />
        ))}
      </Section>
      <Section title='Available stats' isLast>
        <AvailableStats choices={choices} />
      </Section>
    </div>
  );
};
