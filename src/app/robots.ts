import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.APP_URL ?? "http://localhost:3000";
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/archive", "/about", "/contact", "/faq", "/how-it-works", "/report", "/safety"],
      disallow: ["/admin", "/dashboard", "/reports", "/api", "/login", "/register", "/forgot-password", "/reset-password", "/verify-email"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
