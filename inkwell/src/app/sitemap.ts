import { SITE_URL } from "@/config/site";
import type { MetadataRoute } from "next";

// The only pages search engines can list (F32f).
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: SITE_URL }, { url: `${SITE_URL}/privacy` }];
}
