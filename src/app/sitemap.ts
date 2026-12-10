import type { MetadataRoute } from "next";

const siteUrl = "https://tryqualio.pro";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes: Array<{ path: string; changeFrequency: "weekly" | "monthly"; priority: number }> = [
    { path: "", changeFrequency: "weekly", priority: 1 },
    { path: "/produit", changeFrequency: "monthly", priority: 0.9 },
    { path: "/pricing", changeFrequency: "monthly", priority: 0.9 },
    { path: "/vs-trustpilot", changeFrequency: "monthly", priority: 0.85 },
    { path: "/afficher-avis-site", changeFrequency: "monthly", priority: 0.85 },
    { path: "/analyser-avis-app-store", changeFrequency: "monthly", priority: 0.85 },
    { path: "/testeurs", changeFrequency: "monthly", priority: 0.8 },
    { path: "/exemple", changeFrequency: "monthly", priority: 0.7 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.5 },
    { path: "/mentions-legales", changeFrequency: "monthly", priority: 0.3 },
    { path: "/confidentialite", changeFrequency: "monthly", priority: 0.3 },
    { path: "/conditions", changeFrequency: "monthly", priority: 0.3 },
  ];

  return routes.map((route) => ({
    url: `${siteUrl}${route.path}`,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
