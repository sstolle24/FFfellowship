import type { Metadata } from "next";

const SHARE_IMAGE = { url: "/opengraph-image.png", width: 1200, height: 630, alt: "Finally Free" };

/** Public pages: title, search-result description, canonical address and social-share text in one place. */
export function pageMeta(path: string, title: string, description: string, opts: { absoluteTitle?: boolean } = {}): Metadata {
  return {
    title: opts.absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    // A page's own openGraph replaces the site-wide one, so the share image is named here too.
    openGraph: { siteName: "Finally Free Fellowship", type: "website", url: path, title, description, images: [SHARE_IMAGE] },
    twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE.url] },
  };
}

/** Public pages listed in the sitemap: path, how often it changes, priority. */
export const PUBLIC_PAGES: [string, "daily" | "weekly" | "monthly" | "yearly", number][] = [
  ["/", "weekly", 1],
  ["/get-help", "monthly", 0.9],
  ["/get-started", "monthly", 0.9],
  ["/meetings", "weekly", 0.9],
  ["/how-it-works", "monthly", 0.8],
  ["/why-stop-now", "monthly", 0.8],
  ["/about", "monthly", 0.7],
  ["/faq", "monthly", 0.7],
  ["/whats-happening", "daily", 0.7],
  ["/pastors-corner", "weekly", 0.5],
  ["/give", "yearly", 0.4],
  ["/privacy", "yearly", 0.2],
];
