import { BooksContext } from "@/components/contexts/BooksContext";
import { toast } from "@/components/ui/toast";
import { useBooksContext, useLoadedShelf } from "@/hooks/use-books-context";
import { loadShelf } from "@/server/library/library.controller";
import type { ShelfType, UserType } from "@/types";
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/ui/toast", () => ({ toast: { add: vi.fn() } }));
vi.mock("@/hooks/use-default-time-zone", () => ({ useDefaultTimeZone: vi.fn() }));
vi.mock("@/server/library/library.controller", () => ({ loadShelf: vi.fn() }));
const url = vi.hoisted(() => ({ query: "", path: "/books/shelves" }));
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(url.query),
  usePathname: () => url.path,
  useRouter: () => router,
}));

const user = { id: "user-1", email: "reader@example.com" } as UserType;
const shelf = (title: string) =>
  ({ books: [{ id: title }] }) as unknown as ShelfType;
const load = vi.mocked(loadShelf);

const deferred = <T,>() => {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
};

const wrapper = ({ children }: Readonly<{ children: ReactNode }>) => (
  <BooksContext user={user}>{children}</BooksContext>
);
const mount = () => renderHook(() => useBooksContext(), { wrapper });

beforeEach(() => {
  vi.clearAllMocks();
  url.query = "shelf=tbr";
  url.path = "/books/shelves";
  load.mockResolvedValue({ shelf: shelf("a") });
});

describe("BooksContext", () => {
  it("loads the URL's shelf and exposes the user", async () => {
    const { result } = mount();
    expect(result.current.isLoading).toBe(true);
    expect(result.current.shelf).toBeNull();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.shelf).toEqual(shelf("a"));
    expect(result.current.user).toBe(user);
    expect(result.current.filters).toMatchObject({
      shelf: "tbr",
      formats: [],
      search: "",
    });
    expect(load).toHaveBeenCalledWith({ shelf: "tbr" });
  });

  it("ignores filters in the URL, so a reload starts clear", async () => {
    url.query =
      "shelf=finished&format=EBOOK&q=dune&sort=title-asc&page=2&per=20";
    const { result } = mount();
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    expect(load).toHaveBeenCalledWith({ shelf: "finished" });
    expect(result.current.filters).toMatchObject({
      shelf: "finished",
      formats: [],
      search: "",
      page: 1,
    });
  });

  it("shows a view of the same shelf without navigating", async () => {
    const { result } = mount();
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    act(() =>
      result.current.showShelf({
        shelf: "tbr",
        formats: ["EBOOK"],
        search: "dune",
        page: 2,
      }),
    );
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(load).toHaveBeenLastCalledWith({
      shelf: "tbr",
      format: "EBOOK",
      q: "dune",
      page: "2",
    });
    expect(result.current.filters).toMatchObject({
      formats: ["EBOOK"],
      search: "dune",
      page: 2,
    });
    expect(router.push).not.toHaveBeenCalled();
  });

  it("drops the year when leaving Finished", async () => {
    url.query = "shelf=finished";
    const { result, rerender } = mount();
    act(() => result.current.showShelf({ shelf: "finished", formats: [], search: "", year: 2025 }));
    expect(result.current.filters.year).toBe(2025);
    url.query = "shelf=tbr";
    rerender();
    url.query = "shelf=finished";
    rerender();
    expect(result.current.filters.year).toBeUndefined();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
  });

  it("goes to another shelf's address, with only the shelf in it", async () => {
    const { result } = mount();
    act(() =>
      result.current.showShelf({
        shelf: "finished",
        formats: [],
        search: "dune",
      }),
    );
    expect(router.push).toHaveBeenCalledWith("/books/shelves?shelf=finished");
  });

  it("carries the search, filters and page size to another shelf, but not the order or page", async () => {
    const { result, rerender } = mount();
    act(() =>
      result.current.showShelf({
        shelf: "tbr",
        formats: ["EBOOK"],
        search: "dune",
        perPage: 20,
        sort: "title-asc",
        page: 3,
      }),
    );
    url.query = "shelf=dnf";
    rerender();
    expect(result.current.filters).toMatchObject({
      shelf: "dnf",
      formats: ["EBOOK"],
      search: "dune",
      perPage: 20,
      page: 1,
    });
    expect(result.current.filters.sort).toBe("added-desc");
  });

  it("keeps the last shelf and its view on another page, such as a book's", async () => {
    url.query = "shelf=finished";
    const { result, rerender } = mount();
    act(() =>
      result.current.showShelf({
        shelf: "finished",
        formats: [],
        search: "dune",
        page: 2,
      }),
    );
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    url.path = "/books/ub-1";
    url.query = "";
    rerender();
    expect(result.current.filters).toMatchObject({
      shelf: "finished",
      search: "dune",
      page: 2,
    });
    // Nothing new to load for the book's page.
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("keeps a shelf opened by its tab when a book is opened from it", async () => {
    const { result, rerender } = mount();
    act(() =>
      result.current.showShelf({ shelf: "tbr", formats: [], search: "dune" }),
    );
    // The Finished tab is a plain link: only the address changes.
    url.query = "shelf=finished";
    rerender();
    expect(result.current.filters).toMatchObject({
      shelf: "finished",
      search: "dune",
    });
    url.path = "/books/ub-1";
    url.query = "";
    rerender();
    expect(result.current.filters).toMatchObject({
      shelf: "finished",
      search: "dune",
    });
  });

  it("goes to the shelves page from another page, even for the shelf already kept", async () => {
    url.path = "/books/ub-1";
    url.query = "";
    const { result } = mount();
    act(() =>
      result.current.showShelf({ shelf: "tbr", formats: [], search: "" }),
    );
    expect(router.push).toHaveBeenCalledWith("/books/shelves?shelf=tbr");
  });

  it("opens a link's shelf on the view prepared for it", async () => {
    const { result, rerender } = mount();
    act(() =>
      result.current.showShelf({
        shelf: "tbr",
        formats: ["EBOOK"],
        search: "dune",
      }),
    );
    act(() =>
      result.current.prepareShelf({
        shelf: "finished",
        formats: [],
        search: "",
      }),
    );
    url.query = "shelf=finished";
    rerender();
    expect(result.current.filters).toMatchObject({
      shelf: "finished",
      formats: [],
      search: "",
    });
    expect(router.push).not.toHaveBeenCalled();
  });

  it("only sends the shelf's own filters", async () => {
    url.query = "shelf=tbr&next=%2Fsettings&utm=x";
    mount();
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    expect(load).toHaveBeenCalledWith({ shelf: "tbr" });
  });

  it("reloads on refresh, keeping the last shelf while it loads", async () => {
    const { result } = mount();
    await waitFor(() => expect(result.current.shelf).toEqual(shelf("a")));
    const next = deferred<{ shelf: ShelfType }>();
    load.mockReturnValueOnce(next.promise);
    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.isLoading).toBe(true));
    expect(result.current.shelf).toEqual(shelf("a"));
    await act(async () => next.resolve({ shelf: shelf("b") }));
    expect(result.current.shelf).toEqual(shelf("b"));
    expect(result.current.isLoading).toBe(false);
  });

  it("ignores a slow load that a newer one replaced", async () => {
    const slow = deferred<{ shelf: ShelfType }>();
    load
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce({ shelf: shelf("new") });
    const { result } = mount();
    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.shelf).toEqual(shelf("new")));
    await act(async () => slow.resolve({ shelf: shelf("old") }));
    expect(result.current.shelf).toEqual(shelf("new"));
  });

  it("shows the server's error", async () => {
    load.mockResolvedValue({ error: "Too many requests." });
    const { result } = mount();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.shelf).toBeNull();
    expect(toast.add).toHaveBeenCalledWith({
      description: "Too many requests.",
      type: "error",
    });
  });

  it("says so when the shelf can't be loaded at all", async () => {
    load.mockRejectedValue(new Error("network"));
    const { result } = mount();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(toast.add).toHaveBeenCalledWith({
      description: "Your books couldn't be loaded. Try again.",
      type: "error",
    });
  });

  it("has nothing to go back to until the reader moves to another page", async () => {
    url.path = "/books/ub-1";
    url.query = "";
    const { result, rerender } = mount();
    expect(result.current.canGoBack).toBe(false);
    url.path = "/";
    rerender();
    expect(result.current.canGoBack).toBe(true);
    // Coming back to the first page still leaves an earlier one behind it.
    url.path = "/books/ub-1";
    rerender();
    expect(result.current.canGoBack).toBe(true);
    await waitFor(() => expect(load).toHaveBeenCalled());
  });

  it("renders its children", async () => {
    render(<BooksContext user={user}>Shelf page</BooksContext>);
    expect(screen.getByText("Shelf page")).toBeTruthy();
    await waitFor(() => expect(load).toHaveBeenCalled());
  });
});

describe("useBooksContext", () => {
  it("throws outside BooksContext", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useBooksContext())).toThrow(
      "must be used within a BooksContext",
    );
    vi.mocked(console.error).mockRestore();
  });
});

const Loaded = () => <p>{useLoadedShelf().shelf.books.length} books</p>;
// Pages mount their shelf only after the first load, as this gate does.
const Gate = () => (useBooksContext().shelf ? <Loaded /> : null);

describe("useLoadedShelf", () => {
  it("returns the shelf once loaded", async () => {
    render(<Gate />, { wrapper });
    expect(await screen.findByText("1 books")).toBeTruthy();
  });

  it("throws before the shelf has loaded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    load.mockReturnValue(new Promise(() => {}));
    expect(() => renderHook(() => useLoadedShelf(), { wrapper })).toThrow(
      "needs the shelf to have loaded",
    );
    vi.mocked(console.error).mockRestore();
  });
});
