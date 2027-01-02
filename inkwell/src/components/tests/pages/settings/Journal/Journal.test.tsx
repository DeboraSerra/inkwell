import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Journal } from "@/components/pages/settings/Journal";
import { toast } from "@/components/ui/toast";
import { requireUser } from "@/server/auth/auth.guard";
import { setJournalSectionShown } from "@/server/notebook/notebook.controller";
import { journalChoices } from "@/server/notebook/notebook.rules";
import { getJournalChoices } from "@/server/notebook/notebook.service";
import { expectAccessible } from "../../../a11y";

vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("@/server/auth/auth.guard", () => ({ requireUser: vi.fn() }));
vi.mock("@/server/notebook/notebook.service", () => ({ getJournalChoices: vi.fn() }));
vi.mock("@/server/notebook/notebook.controller", () => ({ setJournalSectionShown: vi.fn() }));

const toggle = (name: string) => screen.getByRole("switch", { name });
const isOn = (name: string) => toggle(name).getAttribute("aria-checked") === "true";

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(requireUser).mockResolvedValue({ id: "user-1" } as never);
  vi.mocked(getJournalChoices).mockResolvedValue(journalChoices(["mosaic"]));
  vi.mocked(setJournalSectionShown).mockResolvedValue({});
});

describe("Journal settings", () => {
  it("has the reader's own choice of sections", async () => {
    render(await Journal());
    expect(getJournalChoices).toHaveBeenCalledWith("user-1");
    expect(within(screen.getByRole("region", { name: "Sections" })).getAllByRole("switch")).toHaveLength(15);
    expect(isOn("Reading mosaic")).toBe(false);
    expect(isOn("Booktris")).toBe(true);
    await expectAccessible();
  });

  it("saves each switch at once", async () => {
    render(await Journal());
    await userEvent.click(toggle("Booktris"));
    await userEvent.click(toggle("Reading mosaic"));
    expect(vi.mocked(setJournalSectionShown).mock.calls).toEqual([["booktris", false], ["mosaic", true]]);
    expect([isOn("Booktris"), isOn("Reading mosaic")]).toEqual([false, true]);
    expect(toast.add).not.toHaveBeenCalled();
  });

  it("puts a switch back when it couldn't be saved", async () => {
    vi.mocked(setJournalSectionShown).mockRejectedValue(new Error("offline"));
    render(await Journal());
    await userEvent.click(toggle("Booktris"));
    await waitFor(() => expect(isOn("Booktris")).toBe(true));
    expect(toast.add).toHaveBeenCalledWith({ description: "That couldn't be saved. Please try again.", type: "error" });
  });
});
