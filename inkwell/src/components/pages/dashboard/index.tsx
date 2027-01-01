import { ExtensionGuide } from "@/components/common/ExtensionGuide";
import { dashboardLayout } from "@/lib/dashboard-layout";
import { requireUser } from "@/server/auth/auth.guard";
import { readerDay } from "@/server/auth/reader-day.rules";
import {
  EXTENSION_GUIDE_COOKIE,
  extensionStoreUrl,
  showsExtensionGuide,
} from "@/server/dashboard/extension-guide.rules";
import { currentYear } from "@/server/goals/goal.rules";
import { getYearSections } from "@/server/dashboard/dashboard.service";
import { getDashboardYears } from "@/server/stats/stats.service";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { CurrentlyReading, ReadingNowSkeleton } from "./CurrentlyReading";
import { YearSections } from "./YearSections";
import { YearView } from "./YearView";

// A Server Component: each section that loads data streams in on its own
// inside Suspense, so a slow query doesn't hold up the rest.
export const Dashboard = async () => {
  const [user, store] = await Promise.all([requireUser(), cookies()]);
  const today = readerDay(user);
  const current = currentYear(today);
  const [years, { shown, sections }] = await Promise.all([
    getDashboardYears(user.id, today),
    getYearSections(user.id, current),
  ]);
  const reading = dashboardLayout(sections).beside
    ? "col-span-12 @3xl:col-span-7"
    : "col-span-12";
  const showExtensionGuide = showsExtensionGuide(
    store.get(EXTENSION_GUIDE_COOKIE)?.value,
  );
  return (
    <div className='@container flex flex-col gap-4 p-4'>
      <h1 className='sr-only'>Dashboard</h1>
      <YearView
        current={current}
        // With no section that follows the year, there is none to pick.
        years={shown.length > 0 ? years : []}
        always={
          <>
            {showExtensionGuide && (
              <div className='col-span-12'>
                <ExtensionGuide
                  extensionUrl={extensionStoreUrl(
                    process.env.NEXT_PUBLIC_EXTENSION_URL,
                  )}
                />
              </div>
            )}
            <Suspense fallback={<ReadingNowSkeleton className={reading} />}>
              <CurrentlyReading className={reading} />
            </Suspense>
          </>
        }
      >
        <YearSections year={current} current={current} sections={sections} />
      </YearView>
    </div>
  );
};
