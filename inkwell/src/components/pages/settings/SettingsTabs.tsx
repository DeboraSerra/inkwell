"use client";

import { ScrollingTabsList } from "@/components/common/ScrollingTabsList";
import { Tabs, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";

// The open tab is the address's (`?tab=tokens`; anything else is the first), so the
// sidebar's links change it from the settings too.
export const SettingsTabs = ({
  pages,
}: Readonly<{
  pages: { slug: string; label: string; content: ReactNode }[];
}>) => {
  const tab = useSearchParams().get("tab");
  const open = pages.find(({ slug }) => slug === tab) ?? pages[0];
  return (
    <Tabs
      value={open.slug}
      // Not a navigation: every tab's page is already here.
      onValueChange={(slug) =>
        globalThis.history.replaceState(null, "", `?tab=${slug}`)
      }
    >
      <ScrollingTabsList active={open.slug} aria-label='Settings'>
        {pages.map(({ slug, label }) => (
          <TabsTrigger key={slug} value={slug}>
            {label}
          </TabsTrigger>
        ))}
      </ScrollingTabsList>
      {pages.map(({ slug, content }) => (
        <TabsContent
          className='rounded-md focus-ring'
          key={`${slug}-content`}
          value={slug}
        >
          {content}
        </TabsContent>
      ))}
    </Tabs>
  );
};
