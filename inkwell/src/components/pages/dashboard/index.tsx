import { requireUser } from "@/server/auth/auth.guard";
import {
  EXTENSION_GUIDE_COOKIE,
  extensionStoreUrl,
  showsExtensionGuide,
} from "@/server/dashboard/extension-guide.rules";
import { currentYear } from "@/server/goals/goal.rules";
import { getDashboardYears } from "@/server/stats/stats.service";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { CurrentlyReading, ReadingNowSkeleton } from "./CurrentlyReading";
import { ExtensionGuide } from "./ExtensionGuide";
import { YearSections } from "./YearSections";
import { YearView } from "./YearView";

const READING = "col-span-12 @3xl:col-span-7";

// A Server Component: each section that loads data streams in on its own
// inside Suspense, so a slow query doesn't hold up the rest.
export const Dashboard = async () => {
  const [user, store] = await Promise.all([requireUser(), cookies()]);
  const years = await getDashboardYears(user.id);
  const current = currentYear();
  const showExtensionGuide = showsExtensionGuide(
    store.get(EXTENSION_GUIDE_COOKIE)?.value,
  );
  return (
    <div className='@container flex flex-col gap-4 p-4'>
      <h1 className='sr-only'>Dashboard</h1>
      <YearView
        current={current}
        years={years}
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
            <Suspense fallback={<ReadingNowSkeleton className={READING} />}>
              <CurrentlyReading className={READING} />
            </Suspense>
          </>
        }
      >
        <YearSections year={current} />
      </YearView>
    </div>
  );
};
