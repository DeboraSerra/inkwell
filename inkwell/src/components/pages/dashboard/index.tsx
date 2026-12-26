import { requireUser } from "@/server/auth/auth.guard";
import {
  EXTENSION_GUIDE_COOKIE,
  extensionStoreUrl,
  showsExtensionGuide,
} from "@/server/dashboard/extension-guide.rules";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { CurrentlyReading, ReadingNowSkeleton } from "./CurrentlyReading";
import { ExtensionGuide } from "./ExtensionGuide";

// A Server Component: each section that loads data streams in on its own
// inside Suspense, so a slow query doesn't hold up the rest.
export const Dashboard = async () => {
  const [user, store] = await Promise.all([requireUser(), cookies()]);
  const showExtensionGuide = showsExtensionGuide(
    store.get(EXTENSION_GUIDE_COOKIE)?.value,
  );
  return (
    <div className='flex flex-col gap-4 p-4'>
      <h1 className='text-2xl font-semibold'>
        Welcome{user.name ? `, ${user.name}` : ""}
      </h1>
      <div className='grid grid-cols-12 gap-4 overflow-y-auto'>
        {showExtensionGuide && (
          <div className='col-span-12'>
            <ExtensionGuide
              extensionUrl={extensionStoreUrl(
                process.env.NEXT_PUBLIC_EXTENSION_URL,
              )}
            />
          </div>
        )}
        <div className='col-span-7 min-h-50'>
          <Suspense fallback={<ReadingNowSkeleton />}>
            <CurrentlyReading />
          </Suspense>
        </div>
        <div className='col-span-5 border rounded min-h-50'>
          chart 1 - month calendar with read books
        </div>
        <div className='col-span-4 border rounded min-h-50'>
          chart 2 - year calendar with books finished each month
        </div>
        <div className='col-span-4 border rounded min-h-50'>chart 3</div>
      </div>
    </div>
  );
};
