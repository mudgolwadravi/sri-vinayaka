import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/supabase/env";

export default function robots(): MetadataRoute.Robots {
  const base = getAppUrl().replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/*", "/api/admin/*"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
