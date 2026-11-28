import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { labsEditorial } from "@/data/labs-editorial";
import { isPubliclyListed, linkableRoute, loadProducts } from "@/lib/registry/load";

/**
 * Gallery guard (owner directive, 2026-11-28): every app published under
 * /labs belongs in the labs gallery (the Atlas on /labs). A new top-level
 * labs route that is neither gallery-listed nor explicitly exempt fails
 * this test — add an editorial entry in data/labs-editorial.ts (or a
 * public registry product) instead of extending the lists below.
 *
 * EXEMPT: routes that are not gallery material by design.
 * BASELINE: routes that predate the directive and were never listed.
 * The baseline is frozen — do not add new routes to it.
 */
const EXEMPT: Record<string, string> = {
  "[slug]": "dynamic catch-all, not a single app",
  rig: "retired route serving the temporarily-unavailable notice",
  "rig-simulator-evolution": "archive edition, linked from the v4 app and its gallery entry",
  "private-links": "private link index, not a public lab",
};

const BASELINE = new Set([
  "artemis-tax-efficacy-alpha",
  "artemisix19",
  "bid-radar-wdf-01",
  "bidroom-atlasiq",
  "bidroom-exemplary-contractor",
  "bidroom-verity",
  "civicbid-signal-forge",
  "construction-intelligence-workbench",
  "finance-architecture-5d",
  "geodesic-intelligence",
  "levara-l28-financial-twin",
  "levara-l28-success-gate-immersive",
  "prime-erp",
  "rainbow-house-botanical",
]);

function topLevelLabRoutes(): string[] {
  const labsDir = join(process.cwd(), "app", "labs");
  return readdirSync(labsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .filter((name) => existsSync(join(labsDir, name, "page.tsx")));
}

function gallerySlugs(): Set<string> {
  const slugs = new Set<string>();
  const add = (href: string) => {
    const seg = href.replace(/^\//, "").split("/")[1];
    if (seg) slugs.add(seg);
  };
  for (const entry of labsEditorial) {
    add(entry.href);
    for (const ed of entry.editions ?? []) add(ed.href);
  }
  for (const product of loadProducts()) {
    if (!isPubliclyListed(product)) continue;
    const route = linkableRoute(product);
    if (route) add(route);
  }
  return slugs;
}

describe("labs gallery coverage", () => {
  it("every public labs route is in the gallery, exempt, or grandfathered", () => {
    const gallery = gallerySlugs();
    const uncovered = topLevelLabRoutes().filter(
      (slug) => !gallery.has(slug) && !(slug in EXEMPT) && !BASELINE.has(slug),
    );
    expect(
      uncovered,
      `New labs route(s) missing from the gallery: ${uncovered.join(", ")}. ` +
        "Add an entry in data/labs-editorial.ts (or a public registry product), " +
        "or record a designed exemption in gallery-coverage.test.ts.",
    ).toEqual([]);
  });

  it("baseline and exempt lists name only routes that still exist", () => {
    const routes = new Set(topLevelLabRoutes());
    for (const slug of [...BASELINE, ...Object.keys(EXEMPT)]) {
      expect(routes.has(slug), `Stale gallery-guard entry: ${slug}`).toBe(true);
    }
  });
});
