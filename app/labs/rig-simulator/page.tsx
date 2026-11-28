import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "ARTEMIS v3.1.1 · Drill Rig Field Simulator, Alignment Trainer & Engineering Labs — mobile edition",
  path: "/labs/rig-simulator",
  description:
    "ARTEMIS v3.1.1 mobile-edition drill rig field simulator (layout-only upgrade of v3.1 Augmented: phone-friendly evolution shell, 44px touch targets, 16px form controls, single-column forms and refit-on-rotation canvases — same canonical RigCore maths, drills and tolerances), with operator cab console, live telemetry, pre-start release, geotechnical profile and instructor fault injection — plus the Site Theory Labs augmentation: seeded Random Challenge v2 with the slew / rig-heading setting, restricted-slew and sloped-pad drills, Site Lab and 3D animation, and an evolution toggle back through v3.0.1, the Realistic Simulator, Site Theory Labs, Augmented and original Trainer versions. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulatorPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("drill-rig-alignment-trainer")}
      title="ARTEMIS v3.1.1 · Drill Rig Field Simulator, Alignment Trainer & Engineering Labs — mobile edition"
      src="/geo/rig-simulator"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
    />
  );
}
