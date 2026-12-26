import { describe, expect, it, vi } from "vitest";
import { pickAny } from "@/server/librarian/librarian.rules";

const first = () => 0;
const last = (count: number) => count - 1;

describe("pickAny", () => {
  it("picks among the books not picked yet", () => {
    const chance = vi.fn(last);
    expect(pickAny(["a", "b", "c", "d"], ["d", "b"], chance)).toEqual({ id: "c", startedOver: false });
    expect(chance).toHaveBeenCalledWith(2);
  });

  it("can reach every book", () => {
    const ids = ["a", "b", "c"];
    expect([0, 1, 2].map((index) => pickAny(ids, [], () => index)?.id)).toEqual(ids);
  });

  it("starts over once they all were, without repeating the last one", () => {
    expect(pickAny(["a", "b", "c"], ["b", "c", "a"], first)).toEqual({ id: "b", startedOver: true });
    expect(pickAny(["a", "b", "c"], ["b", "a", "c"], last)).toEqual({ id: "b", startedOver: true });
  });

  it("repeats the only book there is", () => {
    expect(pickAny(["a"], ["a"], first)).toEqual({ id: "a", startedOver: true });
  });

  it("ignores books that left the TBR", () => {
    expect(pickAny(["a"], ["gone"], first)).toEqual({ id: "a", startedOver: false });
  });

  it("picks nothing from an empty TBR", () => {
    expect(pickAny([], [], first)).toBeNull();
    expect(pickAny([], ["gone"], first)).toBeNull();
  });
});
