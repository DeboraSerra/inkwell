import { afterEach, expect, it, vi } from "vitest";

const load = async (domain: string) => {
  vi.resetModules();
  vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", domain);
  const [robots, sitemap] = await Promise.all([import("@/app/robots"), import("@/app/sitemap")]);
  return { robots: robots.default(), sitemap: sitemap.default() };
};

afterEach(() => vi.unstubAllEnvs());

it("lists only the home page and the privacy policy, at the app's own domain", async () => {
  const { robots, sitemap } = await load("inkwell.example");
  expect(sitemap.map(({ url }) => url)).toEqual(["https://inkwell.example", "https://inkwell.example/privacy"]);
  expect(robots.sitemap).toBe("https://inkwell.example/sitemap.xml");
});

// A page kept from them can't say it's not to be listed, as a public wishlist does.
it("keeps search engines from nothing but the API", async () => {
  const { robots } = await load("");
  expect(robots.rules).toEqual({ userAgent: "*", allow: "/", disallow: "/api/" });
  expect(robots.sitemap).toBe("http://localhost:3000/sitemap.xml");
});
