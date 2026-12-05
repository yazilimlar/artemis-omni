import Link from "next/link";

export const metadata = {
  title: "Temples | Immersive6D | Artemis Art",
  description:
    "The Immersive6D temple collection: architectural chambers of the Artemis digital museum series.",
};

const temples = [
  {
    slug: "sala-rotonda",
    title: "Sala Rotonda — Octavian Rotunda",
    thesis: "An eight-sided room where the art is mounted to the architecture itself.",
    meta: "08 sides · 08 art faces · 64 memory panels",
    state: "On view",
  },
];

export default function TemplesIndexPage() {
  return (
    <main className="min-h-screen bg-[#080607] text-[#fff8ed]">
      <section className="mx-auto max-w-5xl px-6 py-20">
        <p className="text-[0.64rem] font-semibold uppercase tracking-[0.22em] text-[#e8bd72]">
          Immersive6D · Collection
        </p>
        <h1 className="mt-4 font-serif text-5xl leading-none md:text-6xl">Temples</h1>
        <div className="mt-12 grid gap-6">
          {temples.map((t) => (
            <Link
              key={t.slug}
              href={`/art/immersive6d/temples/${t.slug}`}
              className="rounded-2xl border border-[#e8bd72]/30 bg-[#120b0c] p-6 transition hover:border-[#e8bd72]"
            >
              <p className="text-[0.64rem] font-semibold uppercase tracking-[0.18em] text-[#e8bd72]">
                {t.state} · {t.meta}
              </p>
              <h2 className="mt-2 font-serif text-3xl">{t.title}</h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#e7d9cf]">{t.thesis}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
