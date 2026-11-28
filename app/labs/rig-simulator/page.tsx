import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "ARTEMIS v4.1 · Drill Rig Field Simulator, Alignment Trainer & Engineering Labs — Clean Edition",
  path: "/labs/rig-simulator",
  description:
    "ARTEMIS v4.1 Clean Edition drill rig field simulator: one compact, mobile-friendly edition with no version shell — the same canonical RigCore maths, drills and tolerances as v3.1.1, with operator cab console, live telemetry, pre-start release, geotechnical profile, instructor fault injection and the Site Theory Labs. New in v4.1: a Drawings tab that drafts three-view technical drawings (front elevation, side elevation, plan) of any pile with dimensions and PNG export, a sticky mobile time bar (1×/5×/10×/30× + pause), cab sound effects and a generative music engine. The Evolution Edition (v3.1.1 and every earlier version, embedded whole) is preserved at /labs/rig-simulator-evolution. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulatorPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("drill-rig-alignment-trainer")}
      title="ARTEMIS v4.1 · Drill Rig Field Simulator, Alignment Trainer & Engineering Labs — Clean Edition"
      src="/geo/rig-simulator"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
    />
  );
}
