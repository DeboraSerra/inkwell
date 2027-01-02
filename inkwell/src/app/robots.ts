import { SITE_URL } from "@/config/site";
import type { MetadataRoute } from "next";

// What search engines can list is said by each page's own `robots` (F32f): none, unless it
// says so. They have to be able to read a page to find that out, so they're not kept from it here.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${SITE_URL}/sitemap.xml` };
}
