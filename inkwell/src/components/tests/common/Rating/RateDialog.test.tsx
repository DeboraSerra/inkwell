import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { RateDialog } from "@/components/common/Rating/RateDialog";
import { saveRatings } from "@/server/reviews/reviews.controller";
import type { RatedRead } from "@/types/reviews.type";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/reviews/reviews.controller", () => ({ saveRatings: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

const onClose = vi.fn();
const open = (ratings: Partial<RatedRead> = {}) => render(<RateDialog read={{ id: "r1", title: "Emma", rating: null, spice: null, formats: [], ...ratings }} onClose={onClose} />);
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const stars = () => within(screen.getByRole("radiogroup", { name: "Your rating" }));
const said = () => screen.getByRole("status").textContent;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(saveRatings).mockResolvedValue({});
});

it("saves half stars, and no spice when it wasn't added", async () => {
  open();
  expect(said()).toBe("Not rated");
  await expectAccessible();
  await userEvent.click(stars().getByRole("radio", { name: "3 and a half stars" }));
  expect(said()).toBe("3 and a half stars");
  await press("Save");
  expect(saveRatings).toHaveBeenCalledWith("r1", 7, null, []);
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
});

it("changes the stars with the arrow keys, and takes them back", async () => {
  open({ rating: 7, spice: 2 });
  stars().getByRole("radio", { name: "3 and a half stars" }).focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(said()).toBe("4 stars");
  await press("Clear your rating");
  expect(said()).toBe("Not rated");
  await waitFor(() => expect(document.activeElement).toBe(stars().getAllByRole("radio")[0]));
  await press("Save");
  expect(saveRatings).toHaveBeenCalledWith("r1", null, 2, []);
});

it("chooses the spice in a second dialog, by what each pepper means, and removes it", async () => {
  open({ rating: 4 });
  await press("Add a spice rating");
  const dialog = within(screen.getByRole("dialog", { name: "Spice rating" }));
  await expectAccessible();
  // The six levels and the X.
  expect(dialog.getAllByRole("button")).toHaveLength(7);
  await userEvent.click(dialog.getByRole("button", { name: /^No spice/ }));
  await waitFor(() => expect(screen.queryByRole("dialog", { name: "Spice rating" })).toBeNull());
  const change = await screen.findByRole("button", { name: "Change the spice rating" });
  await waitFor(() => expect(document.activeElement).toBe(change));
  expect(screen.getByText("No spice")).toBeTruthy();
  await press("Save");
  expect(saveRatings).toHaveBeenLastCalledWith("r1", 4, 0, []);
  await press("Remove the spice rating");
  await waitFor(() => expect(document.activeElement?.textContent).toContain("Add a spice rating"));
});

it("keeps the spice as it was when the second dialog is closed", async () => {
  open({ rating: 4, spice: 2 });
  await press("Change the spice rating");
  const dialog = within(screen.getByRole("dialog", { name: "Spice rating" }));
  expect(dialog.getByRole("button", { pressed: true }).textContent).toMatch(/^2 peppers/);
  await userEvent.click(dialog.getByRole("button", { name: "Close" }));
  expect(await screen.findByText("2 peppers of spice")).toBeTruthy();
  expect(onClose).not.toHaveBeenCalled();
});

it.each([
  [["Yes"], "5 stars"],
  [["No", "Yes"], "4 stars"],
  [["No", "Maybe or no", "Yes"], "4 stars"],
  [["No", "Maybe or no", "Maybe"], "3 stars"],
  [["No", "Maybe or no", "No", "Yes"], "2 stars"],
  [["No", "Maybe or no", "No", "No", "No"], "2 stars"],
  [["No", "Maybe or no", "No", "No", "Yes"], "1 star"],
])("chooses by the reader's questions: %s", async (answers, expected) => {
  open();
  await press("Help me choose");
  for (const answer of answers) await press(answer);
  expect(said()).toBe(expected);
  await waitFor(() => expect(document.activeElement).toBe(stars().getByRole("radio", { name: expected })));
});

it("goes back a question, and closes them without rating", async () => {
  open();
  await press("Help me choose");
  expect(screen.getByRole("dialog", { name: "Help me choose" })).toBeTruthy();
  await waitFor(() => expect(document.activeElement?.textContent).toBe("Did you like all of it?"));
  await press("No");
  expect(document.activeElement?.textContent).toBe("Would you reread it?");
  await expectAccessible();
  await press("Back");
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Back" }).disabled).toBe(true);
  await press("Close");
  expect(said()).toBe("Not rated");
  await waitFor(() => expect(document.activeElement?.textContent).toContain("Help me choose"));
});

it("keeps what was chosen when it can't be saved, and saves nothing unchanged", async () => {
  vi.mocked(saveRatings).mockResolvedValue({ error: "Gone." });
  const { unmount } = open();
  await userEvent.click(stars().getByRole("radio", { name: "Half a star" }));
  await press("Save");
  expect((await screen.findByRole("alert")).textContent).toBe("Gone.");
  expect(said()).toBe("Half a star");
  expect(onClose).not.toHaveBeenCalled();
  unmount();
  vi.mocked(saveRatings).mockClear();
  open({ rating: 6 });
  await press("Save");
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(saveRatings).not.toHaveBeenCalled();
});

it("asks for the format after finishing only when it isn't known", async () => {
  const offered = (formats: RatedRead["formats"]) => render(<RateDialog isOffered read={{ id: "r1", title: "Emma", rating: null, spice: null, formats }} onClose={onClose} />);
  const { unmount } = offered(["EBOOK"]);
  expect(screen.queryByRole("group", { name: "How did you read it?" })).toBeNull();
  await userEvent.click(stars().getByRole("radio", { name: "4 stars" }));
  await press("Save");
  // It stays an ebook, even if another format is bought later.
  expect(saveRatings).toHaveBeenLastCalledWith("r1", 8, null, ["EBOOK"]);
  unmount();
  offered([]);
  expect(screen.getByRole("group", { name: "How did you read it?" })).toBeTruthy();
  await expectAccessible();
  await userEvent.click(screen.getByRole("checkbox", { name: "Physical" }));
  await press("Save");
  expect(saveRatings).toHaveBeenLastCalledWith("r1", null, null, ["PHYSICAL"]);
});
