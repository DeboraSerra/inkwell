import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

// A page opened anew, which only knows what the browser kept.
const openPage = async () => {
  vi.resetModules();
  const { useNightPaused } = await import("@/hooks/use-night-paused");
  return renderHook(() => useNightPaused()).result;
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

it("is remembered for the next visit, until it's undone", async () => {
  const first = await openPage();
  expect(first.current[0]).toBe(false);
  act(() => first.current[1](true));
  expect(first.current[0]).toBe(true);
  const second = await openPage();
  expect(second.current[0]).toBe(true);
  act(() => second.current[1](false));
  expect((await openPage()).current[0]).toBe(false);
});

it("still works in a browser that keeps nothing", async () => {
  const refuse = () => {
    throw new Error("denied");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
  const page = await openPage();
  act(() => page.current[1](true));
  expect(page.current[0]).toBe(true);
});
