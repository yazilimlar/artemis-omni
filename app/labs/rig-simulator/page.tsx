import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "ARTEMIS v3.0.1 · Drill Rig Field Simulator, Alignment Trainer & Engineering Labs",
  path: "/labs/rig-simulator",
  description:
    "ARTEMIS v3.0.1 drill rig field simulator (canonical RigCore maths, Phase 0) with operator cab console, live telemetry, pre-start release, geotechnical profile and instructor fault injection — plus an evolution toggle back through the Realistic Simulator, Site Theory Labs, Augmented and original Trainer versions. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulatorPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("drill-rig-alignment-trainer")}
      title="ARTEMIS v3.0.1 · Drill Rig Field Simulator, Alignment Trainer & Engineering Labs"
      src="/geo/rig-simulator"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
    />
  );
}
