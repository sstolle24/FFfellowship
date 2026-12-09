import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

/** /robots.txt — search engines may read the public site; the member, leader and sign-in pages stay out. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/app", "/leader", "/auth", "/api", "/login"] }],
    sitemap: `${env.siteUrl}/sitemap.xml`,
    host: env.siteUrl,
  };
}
