import { createMetadata } from "@/lib/seo/metadata";
import { labSandbox } from "@/lib/standalone-labs";

export const metadata = createMetadata({
  title: "ARCHÆON · NOÖSPHERE",
  path: "/brain",
  description:
    "ARCHÆON · NOÖSPHERE Vol. 01 — Mind · Planet · Network. An interactive Three.js observatory pairing a cortical brain network (5,200 nodes, synaptic pulses, lobe map, style presets) with a rotating Earth specimen and its planetary network. Illustrative networks, not measured activity. By George Oktem, New York.",
});

export default function BrainPage() {
  return (
    <iframe
      sandbox={labSandbox("archaeon-noosphere")}
      referrerPolicy="no-referrer"
      loading="lazy"
      title="ARCHÆON · NOÖSPHERE — Mind · Planet · Network"
      src="/standalone/archaeon-noosphere.html"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#eee8dc]"
      allow="fullscreen; autoplay"
      allowFullScreen
    />
  );
}
