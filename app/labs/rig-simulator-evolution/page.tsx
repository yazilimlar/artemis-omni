import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "ARTEMIS v3.1.1 · Drill Rig Field Simulator — Evolution Edition (archive)",
  path: "/labs/rig-simulator-evolution",
  description:
    "The Evolution Edition of the Drill Rig Field Simulator, preserved exactly as published: v3.1.1 mobile edition as the default position in a version toggle stepping back through v3.0.1, the Realistic Simulator, Site Theory Labs, Augmented and the original Trainer, each embedded whole with its provenance hash. The current clean single-edition app is v4 at /labs/rig-simulator.",
  noIndex: true,
});

export default function RigSimulatorEvolutionPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("drill-rig-alignment-trainer")}
      title="ARTEMIS v3.1.1 · Drill Rig Field Simulator — Evolution Edition (archive)"
      src="/geo/rig-simulator-evolution"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
    />
  );
}
