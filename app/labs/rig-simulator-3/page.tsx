import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "GEOMAST-RCS v9.7 · EN 1536 Crawler Tramming, Reference Planes & Certification Trial",
  path: "/labs/rig-simulator-3",
  description:
    "EN 1536 bored-pile crawler rig trainer with two technique modules — WO-13 Micropile (20 ft casing string to bedrock, rock seat, bond zone) and WO-14 Jet Grout Column (diameter, length and grout volume) — plus crawler tramming, reference planes, pivot-height collar shift, pad-dip compensation, rotary torque/stall model, city environment and a blind certification trial. Fourteen work orders, five subsystems, seven languages, fully self-contained single file. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigSimulator3Page() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("geomast-rcs-v97")}
      title="GEOMAST-RCS v9.7 · EN 1536 Crawler Tramming, Reference Planes & Certification Trial"
      src="/geo/rig-simulator-3"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0a0e13]"
    />
  );
}
