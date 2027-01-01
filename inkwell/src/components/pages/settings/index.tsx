import { Dashboard } from "./Dashboard";
import { Journal } from "./Journal";
import { Profile } from "./Profile";
import { SettingsTabs } from "./SettingsTabs";
import { Tokens } from "./Tokens";

const PAGES = [
  {
    slug: "profile",
    label: "Profile",
    Component: Profile,
  },
  {
    slug: "tokens",
    label: "Extension tokens",
    Component: Tokens,
  },
  {
    slug: "dashboard",
    label: "Dashboard",
    Component: Dashboard,
  },
  {
    slug: "journal",
    label: "Journal",
    Component: Journal,
  },
];

export const Settings = () => (
  <div className='flex max-w-3xl flex-col gap-4'>
    <h1 className='text-2xl font-semibold'>Settings</h1>
    <SettingsTabs
      pages={PAGES.map(({ slug, label, Component }) => ({
        slug,
        label,
        content: <Component />,
      }))}
    />
  </div>
);
