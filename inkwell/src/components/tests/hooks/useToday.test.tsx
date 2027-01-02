import { timeZoneContext } from "@/components/contexts/TimeZoneContext";
import { useToday } from "@/hooks/useToday";
import { localToday } from "@/lib/date-input";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const Today = () => <p>{useToday()}</p>;
const inZone = (timeZone: string | null) => (
  <timeZoneContext.Provider value={timeZone}>
    <Today />
  </timeZoneContext.Provider>
);

beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-31T23:30:00Z"), toFake: ["Date"] }));
afterEach(() => vi.useRealTimers());

describe("useToday", () => {
  it.each([["Europe/Berlin", "2027-01-01"], ["America/Sao_Paulo", "2026-12-31"], [null, "2026-12-31"]])("is drawn on the server by the stored timezone, %s", (timeZone, day) => {
    expect(renderToString(inZone(timeZone))).toBe(`<p>${day}</p>`);
  });

  it("is the browser's day in the browser", () => {
    render(inZone("Pacific/Kiritimati"));
    expect(screen.getByText(localToday())).toBeTruthy();
  });
});
