"use client";

import { useBooksContext } from "../context";
import { ExtensionGuide } from "./ExtensionGuide";

export const Dashboard = ({
  showExtensionGuide,
  extensionUrl,
}: Readonly<{ showExtensionGuide: boolean; extensionUrl?: string }>) => {
  const { user } = useBooksContext();
  return (
    <div className="flex flex-col gap-4 p-4">
      <h1 className='text-2xl font-semibold'>
        Welcome{user.name ? `, ${user.name}` : ""}
      </h1>
      <div className="grid grid-cols-12 gap-4 overflow-y-auto">
        {showExtensionGuide && (
          <div className="col-span-12">
            <ExtensionGuide extensionUrl={extensionUrl} />
          </div>
        )}
        <div className="col-span-12 border rounded">
          currently reading books (cover, title, author, progress)
        </div>
        <div className="col-span-4 border rounded">
          chart 1
        </div>
        <div className="col-span-4 border rounded">
          chart 2
        </div>
        <div className="col-span-4 border rounded">
          chart 3
        </div>
      </div>
    </div>
  );
};
