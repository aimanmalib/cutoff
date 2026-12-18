import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/config";
import { slugs } from "@/lib/guide-docs";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/try", "/judges", ...slugs.map((s) => `/judges/${s}`)].map((path) => ({ url: `${siteUrl}${path}` }));
}
