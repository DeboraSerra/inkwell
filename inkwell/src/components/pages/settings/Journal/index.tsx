import { requireUser } from "@/server/auth/auth.guard";
import { getJournalChoices } from "@/server/notebook/notebook.service";
import { Section } from "../Section";
import { JournalSwitches } from "./JournalSwitches";

// The sections every year's journal has (F39).
export const Journal = async () => {
  const user = await requireUser();
  return (
    <Section
      title='Sections'
      description="A section you turn off leaves every year's journal."
      isLast
    >
      <JournalSwitches choices={await getJournalChoices(user.id)} />
    </Section>
  );
};
