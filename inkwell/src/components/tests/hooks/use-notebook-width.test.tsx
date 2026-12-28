import { render } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { useNotebookWidth } from "@/hooks/use-notebook-width";
import { rememberNotebookWidth } from "@/server/notebook/notebook.controller";

vi.mock("@/server/notebook/notebook.controller", () => ({ rememberNotebookWidth: vi.fn() }));

let resize: () => void;
let width = 0;
const setWidth = (value: number) => {
  width = value;
  resize();
};
const Place = ({ isWide }: { isWide?: boolean }) => <div ref={useNotebookWidth(isWide)} />;

beforeEach(() => {
  width = 896;
  vi.mocked(rememberNotebookWidth).mockReset().mockResolvedValue();
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => width);
  vi.stubGlobal("ResizeObserver", class {
    constructor(check: () => void) {
      resize = check;
    }
    observe() {}
    disconnect() {}
  });
});

it("tells the server only when it took the notebook for the other width", () => {
  const { rerender } = render(<Place isWide />);
  expect(rememberNotebookWidth).not.toHaveBeenCalled();
  setWidth(895);
  setWidth(600);
  expect(rememberNotebookWidth).toHaveBeenCalledExactlyOnceWith(false);
  // The page comes back counted for one, and then the window grows again.
  rerender(<Place isWide={false} />);
  setWidth(1000);
  expect(rememberNotebookWidth).toHaveBeenLastCalledWith(true);
  expect(rememberNotebookWidth).toHaveBeenCalledTimes(2);
});

it("waits for a notebook, and for it to have a width", () => {
  width = 0;
  const { rerender } = render(<Place />);
  rerender(<Place isWide />);
  expect(rememberNotebookWidth).not.toHaveBeenCalled();
});

it("doesn't ask again when nothing changes, or when it fails", async () => {
  vi.mocked(rememberNotebookWidth).mockRejectedValue(new Error("offline"));
  render(<Place isWide={false} />);
  setWidth(900);
  await Promise.resolve();
  expect(rememberNotebookWidth).toHaveBeenCalledTimes(1);
});
