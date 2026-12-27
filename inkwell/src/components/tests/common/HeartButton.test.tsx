import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HeartButton } from "@/components/common/HeartButton";
import { toast } from "@/components/ui/toast";
import { heartBook } from "@/server/library/library.controller";
import { expectAccessible } from "../a11y";

const context = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("@/components/pages/context", () => ({ useBooksContext: () => context }));
vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("@/server/library/library.controller", () => ({ heartBook: vi.fn() }));

const book = { id: "ub-1", title: "Dune", status: "WISHLIST" as const, hearted: false };
const heart = () => screen.getByRole("button", { name: "Mark Dune as most wanted" });
const pressed = () => heart().getAttribute("aria-pressed");
const filled = () => heart().querySelector("svg")?.classList.contains("fill-current");

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(heartBook).mockResolvedValue({});
});

describe("HeartButton", () => {
  it("fills when clicked, saves it and reloads the shelf", async () => {
    const onChanged = vi.fn();
    render(<HeartButton book={book} onChanged={onChanged} />);
    expect([pressed(), filled()]).toEqual(["false", false]);
    await expectAccessible();
    await userEvent.click(heart());
    expect(heartBook).toHaveBeenCalledWith("ub-1", true);
    expect([pressed(), filled()]).toEqual(["true", true]);
    expect(context.refresh).toHaveBeenCalledTimes(1);
    expect(onChanged).toHaveBeenCalledTimes(1);
  });

  it("takes the heart off again, from the keyboard, keeping the focus", async () => {
    render(<HeartButton book={{ ...book, hearted: true }} />);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(heartBook).toHaveBeenCalledWith("ub-1", false);
    expect([pressed(), filled()]).toEqual(["false", false]);
    expect(document.activeElement).toBe(heart());
  });

  it("goes back and says why when it isn't saved", async () => {
    vi.mocked(heartBook).mockResolvedValue({ error: "That book isn't on your Wishlist." });
    render(<HeartButton book={book} />);
    await userEvent.click(heart());
    expect(pressed()).toBe("false");
    expect(toast.add).toHaveBeenCalledWith({ description: "That book isn't on your Wishlist.", type: "error" });
    expect(context.refresh).not.toHaveBeenCalled();
  });

  it("ignores a second click while the first is saving", async () => {
    let finish: (result: { error?: string }) => void = () => undefined;
    vi.mocked(heartBook).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<HeartButton book={book} />);
    await userEvent.click(heart());
    await userEvent.click(heart());
    expect(heartBook).toHaveBeenCalledTimes(1);
    expect(pressed()).toBe("true");
    await act(async () => finish({}));
  });

  it("follows the book when it's reloaded with another value", () => {
    const { rerender } = render(<HeartButton book={book} />);
    rerender(<HeartButton book={{ ...book, hearted: true }} />);
    expect(pressed()).toBe("true");
  });

  it("isn't there for a book on another list", () => {
    render(<HeartButton book={{ ...book, status: "TO_READ" }} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
