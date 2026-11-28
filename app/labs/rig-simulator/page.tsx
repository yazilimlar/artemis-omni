import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "Drill Rig Alignment Trainer — Engineer & Operator Simulator",
  path: "/labs/rig-simulator",
  description:
    "Realistic drill rig alignment simulator for engineers and operators: trainer drills, theory and site labs, and a full simulator with engineer sign-off, operator controls, torque / ROP / hole-walk physics, six missions and as-built reporting. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulatorPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="eager"
      title="Drill Rig Alignment Trainer — Engineer & Operator Simulator"
      src="/geo/rig-simulator/"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
      allow="fullscreen; clipboard-write"
      allowFullScreen
    />
  );
}
