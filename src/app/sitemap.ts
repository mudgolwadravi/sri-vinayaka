import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/supabase/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getAppUrl().replace(/\/$/, "");
  const routes = [
    "",
    "/about",
    "/gallery",
    "/celebrations",
    "/packages",
    "/book",
    "/availability",
    "/contact",
    "/faqs",
    "/privacy-policy",
    "/terms",
    "/cancellation-policy",
  ];

  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/availability" ? "daily" : "weekly",
    priority: route === "" ? 1 : route === "/book" ? 0.9 : 0.7,
  }));
}
