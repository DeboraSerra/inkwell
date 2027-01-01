import { useSaveTimeZone } from "@/hooks/use-save-time-zone";
import { saveTimeZone } from "@/server/auth/auth.controller";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/auth.controller", () => ({ saveTimeZone: vi.fn() }));

beforeEach(() => {
  vi.restoreAllMocks();
  vi.mocked(saveTimeZone).mockReset().mockResolvedValue();
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({ timeZone: "Europe/Lisbon" } as never);
});

describe("useSaveTimeZone", () => {
  it.each([["none", null], ["another", "Asia/Tokyo"]])("stores the browser's timezone once for a reader with %s", async (_label, saved) => {
    const { rerender } = renderHook(() => useSaveTimeZone(saved));
    await waitFor(() => expect(saveTimeZone).toHaveBeenCalledWith("Europe/Lisbon"));
    rerender();
    expect(saveTimeZone).toHaveBeenCalledTimes(1);
  });

  it("asks nothing when it's the one stored", () => {
    renderHook(() => useSaveTimeZone("Europe/Lisbon"));
    expect(saveTimeZone).not.toHaveBeenCalled();
  });

  it("stays quiet when it can't be saved", async () => {
    vi.mocked(saveTimeZone).mockRejectedValue(new Error("offline"));
    renderHook(() => useSaveTimeZone(null));
    await waitFor(() => expect(saveTimeZone).toHaveBeenCalled());
  });
});
