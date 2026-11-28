"use client";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { hideExtensionGuide } from "@/server/dashboard/dashboard.controller";
import { X } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";

const AMAZON_CONTENT_URL = "https://www.amazon.ca/hz/mycd/digital-console/contentlist/booksAll/dateDsc/";
const LINK = "rounded-sm underline underline-offset-4 hover:text-foreground focus-ring";

export const ExtensionGuide = ({ extensionUrl }: Readonly<{ extensionUrl?: string }>) => {
  const [isHiding, startHiding] = useTransition();

  const hide = () =>
    startHiding(async () => {
      await hideExtensionGuide();
      toast.add({ description: "Guide hidden. Settings → Extension tokens brings it back." });
    });

  return (
    <section aria-labelledby='extension-guide-title' className='flex flex-col gap-3 rounded-lg border p-4 bg-accent-foreground/70'>
      <div className='flex items-start justify-between gap-2'>
        <div className='space-y-1'>
          <h2 id='extension-guide-title' className='text-lg font-semibold'>
            Import your Kindle library
          </h2>
          <p className='text-sm text-muted-foreground'>
            The Inkwell Chrome extension reads your Kindle books from Amazon and adds them to your ebook TBR.
          </p>
        </div>
        <Button
          variant='ghost'
          size='icon-sm'
          aria-label='Hide the extension guide'
          disabled={isHiding}
          onClick={hide}
        >
          <X aria-hidden />
        </Button>
      </div>
      <ol className='list-decimal space-y-2 pl-5 text-sm'>
        <li>
          {extensionUrl ? (
            <>
              <a href={extensionUrl} target='_blank' rel='noreferrer' className={LINK}>
                Install the extension
              </a>{" "}
              from the Chrome Web Store.
            </>
          ) : (
            <>
              Load the extension unpacked: open <code>chrome://extensions</code>, turn on Developer mode, choose
              &ldquo;Load unpacked&rdquo; and pick the <code>extension</code> folder.
            </>
          )}
        </li>
        <li>
          <Link href='/settings?tab=tokens' className={LINK}>
            Create a token
          </Link>{" "}
          and paste it, with Inkwell&apos;s address, into the extension&apos;s options page.
        </li>
        <li>
          Open Amazon&apos;s{" "}
          <a href={AMAZON_CONTENT_URL} target='_blank' rel='noreferrer' className={LINK}>
            Manage Your Content and Devices
          </a>{" "}
          page and click the extension.
        </li>
      </ol>
    </section>
  );
};
