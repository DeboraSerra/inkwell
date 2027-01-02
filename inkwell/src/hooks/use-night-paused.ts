import { useSyncExternalStore } from "react";

const KEY = "nightPaused";
const listeners = new Set<() => void>();
let paused: boolean | undefined;

// A browser can refuse to keep anything: then it's only remembered until the page closes.
const stored = () => {
  try {
    return localStorage.getItem(KEY) === "true";
  } catch {
    return false;
  }
};

const read = () => {
  paused ??= stored();
  return paused;
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const setPaused = (next: boolean) => {
  paused = next;
  try {
    if (next) localStorage.setItem(KEY, "true");
    else localStorage.removeItem(KEY);
  } catch {}
  for (const listener of listeners) listener();
};

// Whether the visitor stopped what moves on the public home page (F32f), on this browser.
export const useNightPaused = () => [useSyncExternalStore(subscribe, read, () => false), setPaused] as const;
