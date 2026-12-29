import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MatrixPage } from "@/components/pages/journal/matrix/MatrixPage";
import { PageStateProvider } from "@/components/contexts/PageStateContext";
import { chooseBook } from "@/server/matrix/matrix.controller";
import { matrixPlaces } from "@/server/matrix/matrix.rules";
import type { Matrix, MatrixChoice } from "@/types/matrix.type";
import { expectAccessible } from "../../../a11y";

vi.mock("@/server/matrix/matrix.controller", () => ({ chooseBook: vi.fn() }));

const TITLES: Record<number, string> = { 1: "Dune", 3: "Emma", 4: "Circe" };
const MONTHS = [1, 3, 4];
const matrixOf = (choices: MatrixChoice[] = []): Matrix => ({
  available: MONTHS,
  books: MONTHS.map((month) => ({ month, book: { readId: `r${month}`, id: `b${month}`, title: TITLES[month], coverUrl: null } })),
  choices,
  places: matrixPlaces(MONTHS, choices),
});
const page = (choices?: MatrixChoice[], year = 2026) => (
  <PageStateProvider state='shown'>
    <MatrixPage year={year} matrix={matrixOf(choices)} />
  </PageStateProvider>
);

const start = async (name = "January, Dune, or March, Emma: not chosen yet") => {
  fireEvent.click(screen.getByRole("button", { name }));
  return within(await screen.findByRole("dialog", { name: "Which did you like more?" }));
};
// The two books asked about.
const asked = () => screen.getByRole("dialog").querySelector("[role=status]")?.textContent;
let clock = 0;
const later = () => {
  clock += 300;
};
const choose = async (title: RegExp) => {
  later();
  await act(async () => fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: title })));
};
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(chooseBook).mockResolvedValue({});
  vi.spyOn(performance, "now").mockImplementation(() => clock);
});

it("asks about each pair, then closes", async () => {
  render(page());
  const dialog = await start();
  expect(asked()).toBe("Dune or Emma");
  expect(dialog.getByText("3 left")).toBeTruthy();
  await expectAccessible();
  const first = dialog.getByRole("button", { name: /Dune/ });
  first.focus();
  await choose(/Dune/);
  expect(asked()).toBe("Dune or Circe");
  expect(document.activeElement).toBe(first);
  await choose(/Circe/);
  expect(dialog.getByText("1 left")).toBeTruthy();
  expect(dialog.queryByRole("button", { name: "Skip" })).toBeNull();
  await choose(/Circe/);
  expect(vi.mocked(chooseBook).mock.calls).toEqual([[2026, "r1", "r3"], [2026, "r4", "r1"], [2026, "r4", "r3"]]);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() => expect(document.activeElement?.getAttribute("data-pair")).toBe("1-3"));
});

it("ignores the second tap of two", async () => {
  render(page());
  await start();
  await choose(/Dune/);
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /Dune/ }));
  expect(chooseBook).toHaveBeenCalledOnce();
});

it("goes back to change a choice, then on again", async () => {
  render(page());
  await start();
  expect(screen.getByRole("button", { name: "Previous" }).getAttribute("aria-disabled")).toBe("true");
  await choose(/Dune/);
  press("Previous");
  expect(asked()).toBe("Dune or Emma");
  expect(screen.getByRole("button", { name: /Dune/, pressed: true })).toBeTruthy();
  press("Next");
  expect(asked()).toBe("Dune or Circe");
  press("Previous");
  await choose(/Dune/);
  expect(chooseBook).toHaveBeenCalledOnce();
  press("Previous");
  await choose(/Emma/);
  expect(chooseBook).toHaveBeenLastCalledWith(2026, "r3", "r1");
  expect(asked()).toBe("Dune or Circe");
});

it("asks about skipped pairs last", async () => {
  render(page());
  await start();
  press("Skip");
  expect(asked()).toBe("Dune or Circe");
  await choose(/Dune/);
  expect(asked()).toBe("Emma or Circe");
  await choose(/Emma/);
  expect(asked()).toBe("Dune or Emma");
  expect(screen.getByText("1 left")).toBeTruthy();
});

it("can be stopped, and continues with what's left", async () => {
  const { rerender } = render(page());
  await start();
  await choose(/Dune/);
  press("Close");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  rerender(page([{ pair: [1, 3], winner: 1 }]));
  const dialog = await start("March, Emma, or April, Circe: not chosen yet");
  expect(asked()).toBe("Emma or Circe");
  expect(dialog.getByText("2 left")).toBeTruthy();
});

it("asks again about a pair that couldn't be saved", async () => {
  render(page([{ pair: [1, 3], winner: 1 }]));
  await start("January, Dune, or April, Circe: not chosen yet");
  let fail = (_: Error) => {};
  vi.mocked(chooseBook).mockReturnValueOnce(new Promise((_, reject) => { fail = reject; }));
  await choose(/Dune/);
  expect(asked()).toBe("Emma or Circe");
  expect(screen.getByText("1 left")).toBeTruthy();
  await act(async () => fail(new Error("offline")));
  expect(screen.getByText("2 left")).toBeTruthy();
  press("Skip");
  expect(asked()).toBe("Dune or Circe");
});

it("closes on the last pair even if it can't be saved, leaving it to be chosen", async () => {
  render(page([{ pair: [1, 3], winner: 1 }, { pair: [1, 4], winner: 4 }]));
  const last = "March, Emma, or April, Circe: not chosen yet";
  await start(last);
  vi.mocked(chooseBook).mockResolvedValueOnce({ error: "No." });
  await choose(/Emma/);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByRole("button", { name: last })).toBeTruthy();
  expect(document.querySelector("canvas")).toBeNull();
});

it("starts from a chosen square, then goes on to those left", async () => {
  render(page([{ pair: [1, 3], winner: 1 }]));
  await start("January, Dune, or March, Emma: January");
  expect(screen.getByRole("button", { name: /Dune/, pressed: true })).toBeTruthy();
  await choose(/Emma/);
  expect(chooseBook).toHaveBeenCalledExactlyOnceWith(2026, "r3", "r1");
  expect(asked()).toBe("Dune or Circe");
});

it("only changes one, and closes, once every pair is chosen", async () => {
  render(page([{ pair: [1, 3], winner: 1 }, { pair: [1, 4], winner: 4 }, { pair: [3, 4], winner: 4 }]));
  const changed = "March, Emma, or April, Circe: April";
  await start(changed);
  expect(screen.queryByRole("button", { name: /Previous|Next|Skip/ })).toBeNull();
  await expectAccessible();
  await choose(/Circe/);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(chooseBook).not.toHaveBeenCalled();
  await start(changed);
  await choose(/Emma/);
  expect(chooseBook).toHaveBeenCalledExactlyOnceWith(2026, "r3", "r4");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

const ALL: MatrixChoice[] = [{ pair: [1, 3], winner: 1 }, { pair: [1, 4], winner: 4 }, { pair: [3, 4], winner: 4 }];
const phase = () => document.querySelector("[data-celebration]")?.getAttribute("data-celebration");

it("pops the squares up, brings the cover forward and ends in fireworks when a matrix with its winner opens, and not before", async () => {
  const { container, rerender } = render(page(ALL.slice(1), 2020));
  expect(phase()).toBe("done");
  rerender(page(ALL, 2020));
  await waitFor(() => expect(phase()).toBe("playing"));
  expect(container.querySelector("canvas")).toBeTruthy();
});

it("plays them after the last pair, once the dialog closes", async () => {
  const { container, rerender } = render(page(ALL.slice(0, 2), 2020));
  await start("March, Emma, or April, Circe: not chosen yet");
  await choose(/Circe/);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(container.querySelector("canvas")).toBeNull();
  rerender(page(ALL, 2020));
  await waitFor(() => expect(phase()).toBe("playing"));
  expect(container.querySelector("canvas")).toBeTruthy();
});

it("has none while more books can come", () => {
  render(page(ALL, 2999));
  expect(phase()).toBe("done");
  expect(document.querySelector("canvas")).toBeNull();
});
