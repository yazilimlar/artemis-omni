import Link from "next/link";

export const metadata = {
  title: "Immersive6D | Artemis Art",
  description:
    "Immersive6D is the Artemis Art digital museum series: navigable architectural chambers where artworks are mounted to the geometry of the room itself.",
};

const seasons = [
  {
    title: "Season I — Desire & the Divine Body",
    thesis:
      "Greco-Roman bodies across fresco, sculpture, myth and Renaissance painting, read inside the rooms that hold them.",
    state: "Now on view",
  },
];

export default function Immersive6DHubPage() {
  return (
    <main className="min-h-screen bg-[#080607] text-[#fff8ed]">
      <section className="mx-auto max-w-5xl px-6 py-20">
        <p className="text-[0.64rem] font-semibold uppercase tracking-[0.22em] text-[#e8bd72]">
          Artemis Art · Digital Museum Series
        </p>
        <h1 className="mt-4 font-serif text-5xl leading-none md:text-7xl">Immersive6D</h1>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-[#e7d9cf]">
          A museum that is also an instrument: each chamber is a true architectural
          body — octagon, hall, court — and every artwork is centered on its wall
          plane. Visit guided the first time; return to wander.
        </p>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <Link
            href="/art/immersive6d/temples"
            className="rounded-2xl border border-[#e8bd72]/30 bg-[#120b0c] p-6 transition hover:border-[#e8bd72]"
          >
            <p className="text-[0.64rem] font-semibold uppercase tracking-[0.18em] text-[#e8bd72]">
              Collection
            </p>
            <h2 className="mt-2 font-serif text-3xl">Temples</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#e7d9cf]">
              The chambers on view. Start with the Sala Rotonda — the Octavian
              Rotunda, eight walls, eight faces of Greco-Roman desire.
            </p>
          </Link>

          <div className="rounded-2xl border border-white/10 bg-[#0d0a0b] p-6">
            <p className="text-[0.64rem] font-semibold uppercase tracking-[0.18em] text-[#e8bd72]">
              Archive
            </p>
            <h2 className="mt-2 font-serif text-3xl">The Deep Shelf</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#e7d9cf]">
              Retired chambers, full narration texts, high-resolution stills and
              scholarly notes live in the archive, so the rooms on view stay lean.
              Opening with Season I.
            </p>
          </div>
        </div>

        <div className="mt-12">
          {seasons.map((s) => (
            <article key={s.title} className="border-t border-white/10 py-6">
              <p className="text-[0.64rem] font-semibold uppercase tracking-[0.18em] text-[#e8bd72]">
                {s.state}
              </p>
              <h3 className="mt-2 font-serif text-2xl">{s.title}</h3>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#e7d9cf]">{s.thesis}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
