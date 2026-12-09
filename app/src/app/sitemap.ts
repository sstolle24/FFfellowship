import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { PUBLIC_PAGES } from "@/lib/seo";

/** /sitemap.xml — the public pages only (the member and leader areas need a sign-in). */
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.map(([path, changeFrequency, priority]) => ({
    url: `${env.siteUrl}${path === "/" ? "" : path}`,
    changeFrequency,
    priority,
  }));
}
