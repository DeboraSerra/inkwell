"use client";

import { TapTooltip } from "@/components/common/TapTooltip";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { setWishlistPublic } from "@/server/wishlist/wishlist.controller";
import { wishlistPath } from "@/server/wishlist/wishlist.rules";
import { cn } from "cn";
import { Check, Copy, Info } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition } from "react";

const COPIED_MS = 2000;

const copyShortcut = () =>
  /Mac|iPhone|iPad/.test(globalThis.navigator.userAgent) ? "⌘C" : "Ctrl+C";

// Turns the reader's public wishlist link on or off (8.2f), and shows the link
// with a copy button while it's on. In settings, on the Profile tab.
export const WishlistShareSwitch = ({
  token: initialToken,
}: Readonly<{ token: string | null }>) => {
  const uid = useId();
  const [token, setToken] = useState(initialToken);
  const [busy, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState(false);
  const linkRef = useRef<HTMLElement>(null);
  // The address the reader is on, so the link works wherever the app runs.
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(globalThis.location.origin), []);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const link = token ? `${origin}${wishlistPath(token)}` : "";

  const toggle = (makePublic: boolean) =>
    startTransition(async () => {
      const result = await setWishlistPublic(makePublic);
      if (result.error !== undefined) {
        toast.add({ description: result.error, type: "error" });
        return;
      }
      setToken(result.token);
      setCopied(false);
      setFallback(false);
      toast.add({
        description: makePublic
          ? "Your wishlist is public."
          : "Your wishlist is private again. The old link no longer works.",
      });
    });

  // The clipboard API needs a secure context, so on plain http the link is
  // selected for the reader to copy instead.
  const selectLink = () => {
    const element = linkRef.current;
    const selection = globalThis.getSelection();
    if (element && selection) selection.selectAllChildren(element);
    setFallback(true);
  };

  const copy = async () => {
    if (!globalThis.navigator.clipboard) {
      selectLink();
      return;
    }
    try {
      await globalThis.navigator.clipboard.writeText(link);
      setFallback(false);
      setCopied(true);
      toast.add({ description: "Link copied." });
    } catch {
      selectLink();
    }
  };

  return (
    <div
      className={cn(
        "flex justify-between flex-wrap gap-3 flex-col items-end",
      )}
    >
      <div className='flex items-center gap-2 min-h-8.5'>
        <Switch
          id={`${uid}-public`}
          checked={token !== null}
          disabled={busy}
          onCheckedChange={(checked) => toggle(checked)}
        />
        <label htmlFor={`${uid}-public`} className='text-sm font-medium'>
          Make your wishlist public?
        </label>
        <TapTooltip
          label='About a public wishlist'
          content={
            <p>Only people with the link will have access to your wishlist</p>
          }
        >
          <Info size={16} />
        </TapTooltip>
      </div>
      {token && (
        <div className='flex flex-col gap-1 max-w-full'>
          <div className='flex items-start gap-2'>
            <code
              ref={linkRef}
              // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls sideways, so the keyboard must reach it
              tabIndex={0}
              className='block min-w-0 whitespace-nowrap rounded border px-2 py-1 text-sm overflow-x-auto scrollbar-none focus-ring'
            >
              {link}
            </code>
            <Button
              type='button'
              variant='outline'
              size={copied ? "sm" : "icon-sm"}
              onClick={copy}
              aria-label={copied ? "Copied" : "Copy link"}
            >
              {copied ? (
                <>
                  <Check aria-hidden='true' />
                  Copied
                </>
              ) : (
                <Copy aria-hidden='true' />
              )}
            </Button>
          </div>
          <p className='text-sm' aria-live='polite'>
            {fallback
              ? `The link is selected. Press ${copyShortcut()} to copy it.`
              : ""}
          </p>
        </div>
      )}
    </div>
  );
};
