import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/try", "/judges"].map((path) => ({ url: `${siteUrl}${path}` }));
}
