import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";
import { getSlugs } from "@/lib/content";
import { tools } from "@/lib/tools";
import { audiences } from "@/data/audiences";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.url;
  const now = new Date();

  const staticRoutes = [
    "",
    "/brain",
    "/solutions",
    "/products",
    "/workbench",
    "/workbench/app",
    "/labs",
    "/labs/artemisix19",
    "/labs/civicbid-intelligence-bridge",
    "/labs/construction-intelligence-workbench",
    "/labs/utility-intelligence-bridge",
    "/labs/utility-intelligence-bridge/dual-story",
    "/labs/utility-intelligence-bridge/field-claims",
    "/labs/utility-intelligence-bridge/qa-capture-studio",
    "/labs/utility-intelligence-bridge/3d-model",
    "/labs/nyc-sewer-simulator",
    "/labs/geodesic-intelligence",
    "/labs/lego-build-studio",
    "/labs/lego-build-studio-music",
    "/labs/lego-build-studio-artemis",
    "/labs/lego-build-studio-artemis-music",
    "/labs/sound-frequency",
    "/labs/turkish-geometry-explorer",
    "/labs/turkish-geometry-explorer-3d",
    "/labs/diana-moonshot",
    "/labs/tax-architecture-2026",
    "/labs/turkiye-atlas",
    "/labs/gokhans-model",
    "/labs/troy-time-atlas",
    "/labs/george-aegean-quest",
    "/academy",
    "/academy/tech-stack-a2",
    "/academy/tech-stack-com-01",
    "/academy/parametric-modeling-multivariable-calculus",
    "/tools",
    "/case-studies",
    "/demo",
    "/portfolio",
    "/library",
    "/library/programs",
    "/insights",
    "/departments",
    "/platform",
    "/about",
    "/about/tech-stack.a1",
    "/contact",
    "/site-map",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : path === "/platform" ? 0.9 : 0.7,
  }));

  const content = (["academy", "labs", "case-studies"] as const).flatMap((collection) =>
    getSlugs(collection).map((slug) => ({
      url: `${base}/${collection}/${slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  );

  const toolRoutes = tools
    .filter((t) => t.status === "live" && !t.noIndex)
    .map((t) => ({
      url: `${base}/tools/${t.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));

  const audienceRoutes = audiences.map((audience) => ({
    url: `${base}/for/${audience.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...content, ...toolRoutes, ...audienceRoutes];
}
