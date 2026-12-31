"use client";

import { drawPage } from "@/lib/page-image";
import type { DrawingMessage } from "@/types/journal.type";
import { type ReactNode, useEffect, useRef } from "react";

// Draws each page inside it and hands it to the window this one is framed in, starting with
// the page in the address's hash.
export const PageDrawer = ({ children }: Readonly<{ children: ReactNode }>) => {
  const place = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const { parent, location } = globalThis;
    if (!place.current || parent === globalThis.window) return;
    let isGone = false;
    const tell = (message: DrawingMessage) => parent.postMessage(message, location.origin);
    const pages = [...place.current.querySelectorAll<HTMLElement>("[data-image]")].map((element) => ({
      element,
      path: element.dataset.image ?? "",
      title: element.dataset.name ?? "",
    }));
    const drawAll = async () => {
      const first = decodeURIComponent(location.hash.slice(1));
      const inOrder = [...pages.filter(({ path }) => path === first), ...pages.filter(({ path }) => path !== first)];
      for (const { element, path } of inOrder) {
        if (isGone) return;
        try {
          const blob = await drawPage(element);
          if (!isGone) tell({ kind: "page", path, blob });
        } catch (error) {
          console.warn(`Drawing ${path} failed`, error);
          tell({ kind: "failed", path });
        }
      }
    };
    tell({ kind: "pages", pages: pages.map(({ path, title }) => ({ path, title })) });
    drawAll();
    return () => {
      isGone = true;
    };
  }, []);

  return <div ref={place}>{children}</div>;
};
