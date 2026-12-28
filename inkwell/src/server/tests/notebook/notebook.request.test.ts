import { expect, it, vi } from "vitest";
import { isNotebookWide } from "@/server/notebook/notebook.request";

const request = vi.hoisted(() => ({ cookie: undefined as string | undefined, userAgent: "" }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (request.cookie ? { value: request.cookie } : undefined) }),
  headers: async () => new Headers({ "user-agent": request.userAgent }),
}));

const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const LAPTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

it.each([
  ["what the browser measured on a phone", "wide", PHONE, true],
  ["what it measured on a laptop", "narrow", LAPTOP, false],
  ["a phone, before that", undefined, PHONE, false],
  ["a laptop, before that", undefined, LAPTOP, true],
  ["a cookie that says something else", "huge", PHONE, false],
])("goes by %s", async (_name, cookie, userAgent, expected) => {
  Object.assign(request, { cookie, userAgent });
  expect(await isNotebookWide()).toBe(expected);
});
