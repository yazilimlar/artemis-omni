import fs from "node:fs";
import { describe, expect, it } from "vitest";
import registry from "@/data/standalone-labs.json";
const html = fs.readFileSync("public/geo/rig-simulator/index.html", "utf8");
type Scenario = { batter: number; az: number };
const source = html.slice(html.indexOf("function unitFromSlopes("), html.indexOf("function projTip("));
const { designAt, residual, advance } = new Function("rad", source + ";return {designAt,residual,advance};")((d: number) => d * Math.PI / 180);
describe("Drill rig trainer release checks", () => {
  it.each([0, 8])("a design-aligned 14 m pile, batter %s, has zero residual", (batter) => {
    const sc: Scenario = { batter, az: 140 };
    const a = 140 * Math.PI / 180;
    const p = advance({ e: 0, n: 0, v: 0 }, { e: batter ? Math.sin(a)/batter : 0, n: batter ? Math.cos(a)/batter : 0 }, 14, 14);
    expect(residual(sc, p, 14).mm).toBeCloseTo(0, 8);
    expect(p.v).toBeCloseTo(designAt(sc, 14).v, 8);
    expect(residual(sc, { ...p, e: p.e + 0.125 }, 14).mm).toBeCloseTo(125, 8);
  });
  it("uses the same metric for the result and export and isolates both routes", () => {
    expect(html).toContain("tipMM=currentResidual().mm");
    expect(html).toContain("tip_offset_mm:Math.round(currentResidual().mm)");
    expect(html).not.toMatch(/<script[^>]+src=|<link[^>]+https?:/);
    const lab = registry.labs.find((x) => x.id === "drill-rig-alignment-trainer");
    expect(lab?.sandbox).toBe("allow-scripts allow-downloads");
    expect(lab?.paths.sort()).toEqual(["/geo/rig-simulator", "/geo/rig-simulator/index.html"]);
    const wrapper = fs.readFileSync("app/labs/rig-simulator/page.tsx", "utf8");
    expect(wrapper).toContain('sandbox={labSandbox("drill-rig-alignment-trainer")}');
  });
});
