import type { MetadataRoute } from "next";

const publicRoutes = ["", "/archive", "/about", "/contact", "/faq", "/how-it-works", "/report", "/safety"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.APP_URL ?? "http://localhost:3000";
  const now = new Date();
  return publicRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route === "/report" ? 0.9 : 0.7,
  }));
}
