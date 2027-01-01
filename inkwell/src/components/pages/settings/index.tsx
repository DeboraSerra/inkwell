import { ScrollingTabsList } from "@/components/common/ScrollingTabsList";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { Dashboard } from "./Dashboard";
import { Journal } from "./Journal";
import { Profile } from "./Profile";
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

// The tab a link opens on (`?tab=tokens`); anything else opens Profile.
const openingTab = (tab?: string) =>
  PAGES.find((it) => it.slug === tab)?.slug ?? PAGES[0].slug;

export const Settings = ({ tab }: Readonly<{ tab?: string }>) => {
  return (
    <div className='flex max-w-3xl flex-col gap-4'>
      <h1 className='text-2xl font-semibold'>Settings</h1>
      <Tabs defaultValue={openingTab(tab)}>
        <ScrollingTabsList aria-label='Settings'>
          {PAGES.map((it) => (
            <TabsTrigger key={it.slug} value={it.slug}>
              {it.label}
            </TabsTrigger>
          ))}
        </ScrollingTabsList>
        {PAGES.map((it) => (
          <TabsContent
            className='rounded-md focus-ring'
            key={`${it.slug}-content`}
            value={it.slug}
          >
            <it.Component />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};
