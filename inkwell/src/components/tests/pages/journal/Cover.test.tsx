import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Cover as NotebookCover } from "@/components/pages/journal/Cover";
import { toast } from "@/components/ui/toast";
import { saveCover } from "@/server/notebook/notebook.controller";
import { expectAccessible } from "../../a11y";

vi.mock("@/server/notebook/notebook.controller", () => ({ saveCover: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));

// With the place the notebook has under it for the form.
const Cover = (props: { year: number; message: string | null }) => {
  const [place, setPlace] = useState<HTMLElement | null>(null);
  return (
    <>
      <NotebookCover {...props} formPlace={place} />
      <div ref={setPlace} />
    </>
  );
};

const message = () => screen.getByRole("heading", { level: 1 }).textContent;
const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Message" });
const press = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  // Not in jsdom.
  Element.prototype.scrollIntoView = vi.fn();
  vi.clearAllMocks();
  vi.mocked(saveCover).mockResolvedValue({});
});

describe("Cover", () => {
  it("says it's a reading journal, with its year and a ready-made message", async () => {
    render(<Cover year={2026} message={null} />);
    expect(message()).toBe("My year in books");
    expect(screen.getByText("Reading journal")).toBeTruthy();
    expect(screen.getByText("2026", { ignore: "[aria-hidden]" })).toBeTruthy();
    await expectAccessible();
  });

  it("shows the message while it's typed, then saves it", async () => {
    const user = userEvent.setup();
    render(<Cover year={2026} message='Dragons' />);
    await user.click(press("Edit cover"));
    expect(document.activeElement).toBe(field());
    expect(field().value).toBe("Dragons");
    await user.clear(field());
    expect(message()).toBe("My year in books");
    await user.type(field(), "Only sequels");
    expect(message()).toBe("Only sequels");
    await expectAccessible();
    await user.click(press("Save"));
    expect(saveCover).toHaveBeenCalledWith(2026, "Only sequels");
    expect(toast.add).toHaveBeenCalledWith({ description: "Your cover is saved." });
    expect(document.activeElement).toBe(press("Edit cover"));
  });

  it("goes back to the saved message on Cancel", async () => {
    const user = userEvent.setup();
    render(<Cover year={2026} message='Dragons' />);
    await user.click(press("Edit cover"));
    await user.type(field(), " and more");
    await user.click(press("Cancel"));
    expect(message()).toBe("Dragons");
    expect(saveCover).not.toHaveBeenCalled();
  });

  it("keeps what was typed when it can't be saved", async () => {
    vi.mocked(saveCover).mockResolvedValue({ error: "Use at most 80 characters." });
    const user = userEvent.setup();
    render(<Cover year={2026} message={null} />);
    await user.click(press("Edit cover"));
    await user.type(field(), "!");
    await user.click(press("Save"));
    expect(screen.getByText("Use at most 80 characters.")).toBeTruthy();
    expect(field().value).toBe("My year in books!");
    expect(toast.add).not.toHaveBeenCalled();
    await expectAccessible();
  });
});
