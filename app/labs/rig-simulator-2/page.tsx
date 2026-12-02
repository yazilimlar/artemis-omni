import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "GEOMAST-RCS v9.6 · EN 1536 Crawler Tramming, Reference Planes & Certification Trial",
  path: "/labs/rig-simulator-2",
  description:
    "GEOMAST-RCS v9.6: EN 1536 bored-pile crawler rig trainer with crawler tramming, reference planes (Z=0, tilted pad, batter azimuth), pivot-height collar shift, pad-dip compensation, rotary torque/stall model and a blind certification trial — now with a procedural city environment (DAY / DUSK / NIGHT / OFF) for the 3D and cab POV views. Twelve work orders, five subsystems, seven languages, fully self-contained single file. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulator2Page() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("geomast-rcs")}
      title="GEOMAST-RCS v9.6 · EN 1536 Crawler Tramming, Reference Planes & Certification Trial"
      src="/geo/rig-simulator-2"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0a0e13]"
    />
  );
}
