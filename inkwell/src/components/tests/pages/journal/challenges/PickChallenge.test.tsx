import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { PickChallenge } from "@/components/pages/journal/challenges/PickChallenge";
import { startChallenge } from "@/server/challenges/challenge.controller";
import { expectAccessible } from "../../../a11y";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/server/challenges/challenge.controller", () => ({ startChallenge: vi.fn() }));

const line = () => screen.getByRole("button", { name: "Alphabet challenge Start" });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(startChallenge).mockResolvedValue({ place: 1 });
});

it("starts one and opens its page", async () => {
  render(<PickChallenge year={2026} challenges={[]} />);
  await expectAccessible();
  fireEvent.click(line());
  await waitFor(() => expect(push).toHaveBeenCalledWith("/journal/2026/challenges/2", { scroll: false }));
  expect(startChallenge).toHaveBeenCalledExactlyOnceWith(2026, "ALPHABET");
});

it.each([[{ error: "You already have this challenge this year." }], [new Error("offline")]])("stays there when it can't be started", async (problem) => {
  if (problem instanceof Error) vi.mocked(startChallenge).mockRejectedValue(problem);
  else vi.mocked(startChallenge).mockResolvedValue(problem);
  render(<PickChallenge year={2026} challenges={[]} />);
  fireEvent.click(line());
  await waitFor(() => expect(line().getAttribute("aria-disabled")).toBe("false"));
  expect(startChallenge).toHaveBeenCalled();
  expect(push).not.toHaveBeenCalled();
});

it("opens one already started, and says how far along it is", async () => {
  const squares = [{ place: 1, asks: "A", read: null }];
  render(<PickChallenge year={2026} challenges={[{ id: "c1", kind: "ALPHABET", look: "COVERS", squares, filled: 0 }]} />);
  expect(screen.getByRole("link", { name: "Alphabet challenge 0 of 1" }).getAttribute("href")).toBe("/journal/2026/challenges/2");
  expect(screen.queryByRole("button")).toBeNull();
  await expectAccessible();
});
