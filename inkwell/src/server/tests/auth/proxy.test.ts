import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { config, proxy } from "@/proxy";

const open = (path: string, isSignedIn = false) => proxy(new NextRequest(`https://inkwell.test${path}`, { headers: isSignedIn ? { cookie: "__session=x" } : {} })).headers;

it("shows the public home page at / until there's a session", () => {
  expect(open("/").get("x-middleware-rewrite")).toBe("https://inkwell.test/welcome");
  expect(open("/", true).get("x-middleware-rewrite")).toBeNull();
  expect(open("/", true).get("location")).toBeNull();
});

it("sends anyone not signed in from the other pages to sign in, and back after", () => {
  expect(open("/books/shelves?shelf=tbr").get("location")).toBe("https://inkwell.test/login?next=%2Fbooks%2Fshelves%3Fshelf%3Dtbr");
  for (const path of ["/login", "/privacy", "/welcome", "/wishlist/abc"]) expect(open(path).get("location")).toBeNull();
  expect(open("/welcomes").get("location")).toContain("/login");
});

it("leaves what search engines and shared links read open to anyone", () => {
  const isChecked = (path: string) => new RegExp(`^${config.matcher[0]}$`).test(path);
  for (const path of ["/robots.txt", "/sitemap.xml", "/welcome/opengraph-image.jpg"]) expect(isChecked(path)).toBe(false);
  expect(isChecked("/settings")).toBe(true);
});
