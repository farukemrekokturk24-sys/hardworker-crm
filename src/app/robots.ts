import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

const BASE = siteUrl();

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/panel", "/emlakci", "/api", "/s/"] },
    sitemap: `${BASE}/sitemap.xml`,
  };
}
