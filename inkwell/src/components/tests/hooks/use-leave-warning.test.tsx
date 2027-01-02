import { renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useLeaveWarning } from "@/hooks/use-leave-warning";

const leave = (target: EventTarget, type: string, details = {}) => {
  const event = Object.assign(new Event(type, { cancelable: true }), details);
  target.dispatchEvent(event);
  return event.defaultPrevented;
};

afterEach(() => vi.unstubAllGlobals());

it("asks about a reload and going back only while something is unsaved", () => {
  const navigation = new EventTarget();
  vi.stubGlobal("navigation", navigation);
  const ask = vi.fn();
  const { rerender, unmount } = renderHook(({ isUnsaved }) => useLeaveWarning(isUnsaved, ask), { initialProps: { isUnsaved: false } });
  expect(leave(globalThis, "beforeunload")).toBe(false);
  rerender({ isUnsaved: true });
  expect(leave(globalThis, "beforeunload")).toBe(true);
  expect(leave(navigation, "navigate", { navigationType: "push" })).toBe(false);
  expect(ask).not.toHaveBeenCalled();
  expect(leave(navigation, "navigate", { navigationType: "traverse" })).toBe(true);
  expect(ask).toHaveBeenCalledOnce();
  unmount();
  expect(leave(globalThis, "beforeunload")).toBe(false);
  expect(leave(navigation, "navigate", { navigationType: "traverse" })).toBe(false);
});

it("still warns in a browser that can't tell about going back", () => {
  vi.stubGlobal("navigation", undefined);
  renderHook(() => useLeaveWarning(true, vi.fn()));
  expect(leave(globalThis, "beforeunload")).toBe(true);
});
