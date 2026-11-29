import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "Drill Rig Alignment Trainer · v5.2 Cockpit",
  path: "/labs/rig-simulator",
  description:
    "Drill Rig Alignment Trainer, v5.2 Cockpit edition: built on Grok's v5.1 rebuild (verified maths, one-screen cockpit) with the permanent 3-slider deck (slew, mast X, mast Y on every drill) and the restricted-slew window enforced on every control path. New in this build: zoom in/out for the 3D views, a Drawings tab with three-view technical drawings (front elevation, side elevation, plan) with dimensions and PNG export, a generative rig sound engine (diesel idle, drilling rumble, hammer pulses in hard strata, stall thud), and a Forces tab plotting reaction force against time and against depth, sampled live while drilling. The Evolution Edition (v3.1.1 and every earlier version, embedded whole) is preserved at /labs/rig-simulator-evolution. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulatorPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("drill-rig-alignment-trainer")}
      title="Drill Rig Alignment Trainer · v5.2 Cockpit"
      src="/geo/rig-simulator"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
    />
  );
}
