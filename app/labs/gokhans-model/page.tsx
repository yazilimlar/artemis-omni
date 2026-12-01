import { labSandbox } from "@/lib/standalone-labs";
import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "Türkiye → New York Spice Business Model",
  path: "/labs/gokhans-model",
  description:
    "Interactive 36-month business model for a Türkiye → New York spice import, sterilization and packing venture: startup schedule and Gantt, permits and fees, landed cost per kg, channel and SKU sales build, P&L, cash flow and balance sheet, funding and returns, and four live scenarios (Conservative, Base, Aggressive, Downside) with fully editable assumptions and Excel export. Planning model — figures are estimates, not legal, tax or investment advice. Published as an Artemis Labs module.",
  noIndex: true,
});

export default function GokhansModelPage() {
  return (
    <iframe
      referrerPolicy="no-referrer"
      loading="lazy"
      sandbox={labSandbox("gokhans-model")}
      title="Türkiye → New York Spice Import & Packing — 36-Month Business Model"
      src="/standalone/gokhans-model.html"
      className="fixed inset-0 z-[60] h-dvh w-screen border-0 bg-[#f6f4ef]"
      allow="fullscreen; clipboard-write"
      allowFullScreen
    />
  );
}
