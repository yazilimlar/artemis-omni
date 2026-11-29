import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "Drill Rig Alignment Trainer · v6.0 Cockpit",
  path: "/labs/rig-simulator",
  description:
    "Drill Rig Alignment Trainer, v6.0 Cockpit: a clean rebuild on the original trainer maths (equivalence-proven). Live 3D strata section with depth ruler and bedrock, pile shaft coloured by layer resistance, the pile's normal planes at head and tip swinging with the angles; two-axis orbit, focal zoom (buttons, wheel, pinch), two-finger pan and double-tap reset. Drawings tab (three-view with dimensions, PNG export), Forces tab (reaction vs time and depth, PNG export) and generative rig sound. Slew, mast X and mast Y are on the deck on every drill, and the restricted-slew window holds on every input path. The Evolution Edition (v3.1.1 and every earlier version, embedded whole) is preserved at /labs/rig-simulator-evolution. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulatorPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("drill-rig-alignment-trainer")}
      title="Drill Rig Alignment Trainer · v6.0 Cockpit"
      src="/geo/rig-simulator"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
    />
  );
}
