import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "Drill Rig Alignment Trainer · v5.4 Cockpit",
  path: "/labs/rig-simulator",
  description:
    "Drill Rig Alignment Trainer, v5.4 Cockpit edition: full gesture control in the 3D view — drag to orbit (sideways to turn, up/down to tilt; grabbing pauses the auto-rotation), two-finger drag to pan, pinch / wheel / buttons to zoom on the shaft's focal point, double-tap to reset the view. The scene is colour-graded for readability: soil strata shaded gradually light-to-deep with a metre depth ruler and bedrock at the base, the pile shaft coloured by the resistance of the layer it is drilling (amber to red), the tip error graded green/amber/red, and the pile's normal planes shown at both head and tip, swinging live as the angles change. Also on board: permanent 3-slider deck with the restricted-slew window enforced on every path, Drawings tab (3-view technical drawings), generative rig sound, and the Forces tab (reaction vs time / vs depth). The Evolution Edition (v3.1.1 and every earlier version, embedded whole) is preserved at /labs/rig-simulator-evolution. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulatorPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("drill-rig-alignment-trainer")}
      title="Drill Rig Alignment Trainer · v5.4 Cockpit"
      src="/geo/rig-simulator"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
    />
  );
}
