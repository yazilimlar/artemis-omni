import { createMetadata } from "@/lib/seo/metadata";

export const metadata = createMetadata({
  title: "Temporarily unavailable",
  path: "/labs/rig",
  description: "This page is temporarily unavailable.",
  noIndex: true,
});

export default function RigPage() {
  return (
    <main className="fixed inset-0 z-[60] flex h-dvh w-screen flex-col items-center justify-center bg-[#0b0f14] px-6 text-center text-[#dfe7f1]">
      <h1 className="text-2xl font-semibold">Temporarily unavailable</h1>
      <p className="mt-3 text-base text-[#8a99ad]">This page is temporarily unavailable.</p>
    </main>
  );
}
