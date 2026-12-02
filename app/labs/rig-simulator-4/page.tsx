import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "GEOMAST-RCS v9.8 · EN 1536 Crawler Tramming, Reference Planes & Certification Trial",
  path: "/labs/rig-simulator-4",
  description:
    "GEOMAST-RCS v9.8: the v9.7 trainer (micropile and jet-grout technique modules included) rebuilt as a full-viewport layout — the 3D view fills the screen and every control group floats as a minimisable panel with hide-all and a shared opacity setting, on desktop and phone. Same work orders, physics, scoring and kinematics as v9.7; layout only. Fully self-contained single file. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulator4Page() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("geomast-rcs-v98")}
      title="GEOMAST-RCS v9.8 · EN 1536 Crawler Tramming, Reference Planes & Certification Trial"
      src="/geo/rig-simulator-4"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0a0e13]"
    />
  );
}
