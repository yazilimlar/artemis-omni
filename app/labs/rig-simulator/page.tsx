import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "Drill Rig Alignment Trainer · v5 Cockpit",
  path: "/labs/rig-simulator",
  description:
    "Drill Rig Alignment Trainer, v5 Cockpit edition: a clean single-screen rebuild of the trainer — slew, mast X/Y, lock and hold-to-drill in one cockpit, with the theory, site labs and field calculator built in. The restricted-slew window is enforced on every control path (slider, +/− nudge buttons and hold-to-repeat). The Evolution Edition (v3.1.1 and every earlier version, embedded whole) is preserved at /labs/rig-simulator-evolution. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulatorPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("drill-rig-alignment-trainer")}
      title="Drill Rig Alignment Trainer · v5 Cockpit"
      src="/geo/rig-simulator"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
    />
  );
}
