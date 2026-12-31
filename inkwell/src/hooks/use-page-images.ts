import type { DrawingMessage, PageImage } from "@/types/journal.type";
import { useEffect, useRef, useState } from "react";

// Longer than the copy takes to say which pages it has.
const WAIT_MS = 30_000;

// The images of a year's pages, as the hidden copy of the notebook in `frame` draws them.
// `isLost` when the copy doesn't open.
export function usePageImages() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [images, setImages] = useState<PageImage[]>([]);
  const [isLost, setIsLost] = useState(false);

  useEffect(() => {
    const urls: string[] = [];
    const timer = setTimeout(() => setIsLost(true), WAIT_MS);
    const change = (path: string, next: Partial<PageImage>) =>
      setImages((now) => now.map((image) => (image.path === path ? { ...image, ...next } : image)));
    const hear = (event: MessageEvent<DrawingMessage>) => {
      if (event.origin !== location.origin || !frame.current || event.source !== frame.current.contentWindow) return;
      const message = event.data;
      if (message.kind === "pages") {
        clearTimeout(timer);
        setIsLost(false);
        setImages(message.pages);
      } else if (message.kind === "page") {
        const url = URL.createObjectURL(message.blob);
        urls.push(url);
        change(message.path, { blob: message.blob, url });
      } else if (message.kind === "failed") change(message.path, { isFailed: true });
    };
    globalThis.addEventListener("message", hear);
    return () => {
      clearTimeout(timer);
      globalThis.removeEventListener("message", hear);
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, []);

  return { frame, images, isLost };
}
