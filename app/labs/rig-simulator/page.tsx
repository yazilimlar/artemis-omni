import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "Drill Rig Alignment Trainer · v5.3 Cockpit",
  path: "/labs/rig-simulator",
  description:
    "Drill Rig Alignment Trainer, v5.3 Cockpit edition: the 3D view rebuilt as a real scene — a geological section wall showing the soil strata and bedrock, a pile shaft that visibly descends through the layers as you drill, the pad plane, and the pile's own normal plane at the tip that re-orients live as you change heading and mast angles. Zoom is focal (the shaft stays centred), by buttons, mouse wheel or two-finger pinch. Also on board: permanent 3-slider deck with the restricted-slew window enforced on every path, Drawings tab (3-view technical drawings), generative rig sound, and the Forces tab (reaction vs time / vs depth). The Evolution Edition (v3.1.1 and every earlier version, embedded whole) is preserved at /labs/rig-simulator-evolution. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulatorPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("drill-rig-alignment-trainer")}
      title="Drill Rig Alignment Trainer · v5.3 Cockpit"
      src="/geo/rig-simulator"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
    />
  );
}
