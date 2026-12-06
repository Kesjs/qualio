import type { MetadataRoute } from "next";

const siteUrl = "https://tryqualio.pro";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/dashboard",
        "/api/",
        "/avis/",
        "/rapport/",
        "/partage/",
        "/onboarding",
        "/login",
        "/billing/",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
