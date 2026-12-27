import { useDefaultTimeZone } from "@/hooks/use-default-time-zone";
import { saveDefaultTimeZone } from "@/server/auth/auth.controller";
import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/auth.controller", () => ({ saveDefaultTimeZone: vi.fn() }));

beforeEach(() => {
  vi.restoreAllMocks();
  vi.mocked(saveDefaultTimeZone).mockReset().mockResolvedValue();
  vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions").mockReturnValue({ timeZone: "Europe/Lisbon" } as never);
});

describe("useDefaultTimeZone", () => {
  it("stores the browser's timezone once for a reader with none", async () => {
    const { rerender } = renderHook(() => useDefaultTimeZone(null));
    await waitFor(() => expect(saveDefaultTimeZone).toHaveBeenCalledWith("Europe/Lisbon"));
    rerender();
    expect(saveDefaultTimeZone).toHaveBeenCalledTimes(1);
  });

  it("leaves a stored timezone alone", () => {
    renderHook(() => useDefaultTimeZone("Asia/Tokyo"));
    expect(saveDefaultTimeZone).not.toHaveBeenCalled();
  });

  it("stays quiet when it can't be saved", async () => {
    vi.mocked(saveDefaultTimeZone).mockRejectedValue(new Error("offline"));
    renderHook(() => useDefaultTimeZone(null));
    await waitFor(() => expect(saveDefaultTimeZone).toHaveBeenCalled());
  });
});
