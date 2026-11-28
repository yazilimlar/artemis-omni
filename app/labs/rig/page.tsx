import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "WRY · LIRR Mechanical — Schematic System Simulation",
  path: "/labs/rig",
  description:
    "Schematic system simulation of the Western Rail Yards LIRR mechanical / track ventilation design (30% design, Rev 1, 27 Mar 2026): track ventilation, hydronics and outside-air systems with schedule-based equipment counts. Illustrative layout, not as-built geometry. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function RigPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="eager"
      title="WRY · LIRR Mechanical — Schematic System Simulation"
      src="/geo/rig/"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#0b0f14]"
      allow="fullscreen; clipboard-write"
      allowFullScreen
    />
  );
}
