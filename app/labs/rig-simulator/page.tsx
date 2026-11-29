import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "ARTEMIS v4.7 · Drill Rig Field Simulator, Alignment Trainer & Engineering Labs — Clean Edition",
  path: "/labs/rig-simulator",
  description:
    "ARTEMIS v4.1 Clean Edition drill rig field simulator: one compact, mobile-friendly edition with no version shell — the same canonical RigCore maths, drills and tolerances as v3.1.1, with operator cab console, live telemetry, pre-start release, geotechnical profile, instructor fault injection and the Site Theory Labs. Drawings tab drafts three-view technical drawings (front elevation, side elevation, plan) of any pile with dimensions and PNG export; cab sound effects and a generative music engine. Mobile Drive Deck, one-tap Random Challenges and the Lab 5 reference-point lab from v4.2, the Drawings studio from v4.1. Survey Drill workflow, live profile, rig sound and scene zoom from v4.3–v4.4. The P0 core, AMA, slew accounting and Live Views stand. New in v4.7: a cockpit layout — the rig scene pins at the top of the screen and the full control deck (all five cab sliders, time bar, drive actions) pins at the bottom in a collapsible dock, on desktop and mobile alike, so the rig and its controls are always on the same screen. AMA's unlock is also tightened: a mast that merely boots inside tolerance no longer counts as a manual pass. The Evolution Edition (v3.1.1 and every earlier version, embedded whole) is preserved at /labs/rig-simulator-evolution. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulatorPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("drill-rig-alignment-trainer")}
      title="ARTEMIS v4.7 · Drill Rig Field Simulator, Alignment Trainer & Engineering Labs — Clean Edition"
      src="/geo/rig-simulator"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
    />
  );
}
