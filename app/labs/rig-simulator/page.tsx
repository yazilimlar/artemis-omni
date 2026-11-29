import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "ARTEMIS v4.5 · Drill Rig Field Simulator, Alignment Trainer & Engineering Labs — Clean Edition",
  path: "/labs/rig-simulator",
  description:
    "ARTEMIS v4.1 Clean Edition drill rig field simulator: one compact, mobile-friendly edition with no version shell — the same canonical RigCore maths, drills and tolerances as v3.1.1, with operator cab console, live telemetry, pre-start release, geotechnical profile, instructor fault injection and the Site Theory Labs. Drawings tab drafts three-view technical drawings (front elevation, side elevation, plan) of any pile with dimensions and PNG export; cab sound effects and a generative music engine. Mobile Drive Deck, one-tap Random Challenges and the Lab 5 reference-point lab from v4.2, the Drawings studio from v4.1. Survey Drill workflow, live profile, rig sound and scene zoom from v4.3–v4.4. v4.5 is the Round 4 P0 core pass (DeepSeek physics review + Claude's shared-maths gate, approved by the owner): a shipped RigCore cross-check battery proving simulator, trainer and labs agree to 0.0000° across flat and sloped pads; saturating torque; tip-speed RPM optimum; walk recalibrated toward ~50 mm at 18 m; a projection band on the toe readout; seeded ground (same seed = same hole); stall timing on real seconds; and Automatic Mast Alignment with two design-intent memory positions, unlocked only after a held manual alignment pass. The Evolution Edition (v3.1.1 and every earlier version, embedded whole) is preserved at /labs/rig-simulator-evolution. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulatorPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("drill-rig-alignment-trainer")}
      title="ARTEMIS v4.5 · Drill Rig Field Simulator, Alignment Trainer & Engineering Labs — Clean Edition"
      src="/geo/rig-simulator"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
    />
  );
}
