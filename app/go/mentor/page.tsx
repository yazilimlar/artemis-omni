import Link from "next/link";
import { cookies } from "next/headers";
import { createMetadata } from "@/lib/seo/metadata";
import { COOKIE_NAME, configuredPassword, verifySession } from "@/lib/mentor/session";
import { loadCalendar } from "@/lib/mentor/fetch-calendar";
import { feedAdvice } from "@/lib/mentor/feeds";
import { addDays, calendarIndex, isCivilDate, monthGrid, toNewYork, type Occurrence } from "@/lib/mentor/ics";

// Private page: MENS v0.6 and the owner's live Google Calendar behind a server-side password (MENS-001 · CHRONOS).
// Nothing personal is rendered, fetched or sent before the password check passes. Signed in, the page shows MENS
// (served by /go/mentor/app, which checks the session again); ?view=calendar keeps the plain month list.
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export const metadata = createMetadata({ title: "Mentor", path: "/go/mentor", noIndex: true, description: "Private page." });

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const longDate = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
const shell = "min-h-dvh bg-[#05080d] px-4 pb-16 pt-28 text-[#e8eefc] sm:px-8";

function Gate({ configured, error }: { configured: boolean; error: boolean }) {
  return (
    <main className={shell}>
      <section className="mx-auto max-w-sm rounded-2xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/50">MENS · Mentor</p>
        <h1 className="mt-2 font-serif text-3xl">Private calendar</h1>
        {configured ? (
          <form method="post" action="/go/mentor/login" className="mt-6 space-y-3">
            <label className="block text-sm text-white/70" htmlFor="mentor-password">Password</label>
            <input id="mentor-password" name="password" type="password" required autoComplete="current-password" autoFocus
              className="w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-base outline-none focus:border-sky-400" />
            {error ? <p className="text-sm text-rose-300" role="alert">That password didn&apos;t work.</p> : null}
            <button type="submit" className="w-full rounded-lg bg-sky-500/90 px-3 py-2 font-medium text-black hover:bg-sky-400">Open</button>
          </form>
        ) : (
          <p className="mt-6 text-sm text-white/70">This page is not switched on yet.</p>
        )}
      </section>
    </main>
  );
}

function MensFrame({ date }: { date: string | null }) {
  return (
    <div id="mens-frame" className="fixed inset-0 z-[100] bg-[#05080d]">
      {/* the site header and footer sit behind the full-screen frame: take them out of view and out of the keyboard order */}
      <style>{"body:has(#mens-frame) > :not(main):not(script){display:none !important}"}</style>
      <iframe src={`/go/mentor/app${date ? `?date=${date}` : ""}`} title="MENS · Mentor" className="h-full w-full border-0" allow="fullscreen" />
    </div>
  );
}

function Item({ o }: { o: Occurrence }) {
  return (
    <li className="flex gap-3 border-b border-dashed border-white/10 py-1.5 text-sm">
      <time className="w-16 shrink-0 font-mono text-xs text-sky-300">{o.allDay ? "all day" : o.end ? `${o.time}–${o.end}` : o.time}</time>
      <span>{o.title}{o.location ? <span className="text-white/50"> · {o.location}</span> : null}{o.source ? <span className="block text-[11px] text-white/40">{o.source}</span> : null}</span>
    </li>
  );
}

export default async function MentorPage({ searchParams }: { searchParams: Promise<{ m?: string; d?: string; e?: string; view?: string }> }) {
  const sp = await searchParams;
  const password = configuredPassword();
  const jar = await cookies();
  if (!verifySession(jar.get(COOKIE_NAME)?.value, password)) return <Gate configured={!!password} error={sp.e === "1"} />;
  if (sp.view !== "calendar") return <MensFrame date={sp.d && isCivilDate(sp.d) ? sp.d : null} />;

  const today = toNewYork(new Date()).date;
  const sel = sp.d && isCivilDate(sp.d) ? sp.d : today;
  const month = sp.m && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.m) ? sp.m : sel.slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const grid = monthGrid(y, m);
  const prev = m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  const cal = await loadCalendar();
  // each panel gets its own small window, so browsing far back or ahead never crowds out another panel
  const gridIdx = calendarIndex(cal.events, grid[0].date, grid[41].date);
  const upIdx = calendarIndex(cal.events, today, addDays(today, 13));
  const selIdx = calendarIndex(cal.events, sel, sel);
  const readOk = cal.feeds.filter((f) => f.ok);
  const monthEmpty = !grid.some((c) => c.inMonth && gridIdx[c.date]?.length);
  const upcoming = Array.from({ length: 14 }, (_, i) => addDays(today, i)).filter((d) => upIdx[d]?.length);

  return (
    <main className={shell}>
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/50">MENS · CHRONOS · Mentor</p>
              <h1 className="font-serif text-3xl">{MONTHS[m - 1]} {y}</h1>
            </div>
            <nav className="flex items-center gap-2 text-sm">
              <Link prefetch={false} className="rounded-md border border-white/15 px-3 py-1 hover:border-sky-400" href={`/go/mentor?view=calendar&m=${prev}`} aria-label="Previous month">‹</Link>
              <Link prefetch={false} className="rounded-md border border-white/15 px-3 py-1 hover:border-sky-400" href="/go/mentor?view=calendar">Today</Link>
              <Link prefetch={false} className="rounded-md border border-white/15 px-3 py-1 hover:border-sky-400" href={`/go/mentor?view=calendar&m=${next}`} aria-label="Next month">›</Link>
              <Link prefetch={false} className="rounded-md border border-sky-400/60 px-3 py-1 text-sky-200 hover:border-sky-300" href={`/go/mentor?d=${sel}`}>Open MENS</Link>
              <form method="post" action="/go/mentor/logout"><button className="rounded-md border border-white/15 px-3 py-1 text-white/70 hover:border-rose-400">Lock</button></form>
            </nav>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1 text-center font-mono text-[11px] text-white/50">{WD.map((w) => <div key={w}>{w}</div>)}</div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {grid.map((c) => {
              const items = gridIdx[c.date] ?? [];
              return (
                <Link prefetch={false} key={c.date} href={`/go/mentor?view=calendar&m=${month}&d=${c.date}`}
                  className={`min-h-[86px] rounded-lg border p-1.5 text-left text-xs transition ${c.date === sel ? "border-sky-400 bg-sky-400/10" : "border-white/10 hover:border-white/30"} ${c.inMonth ? "" : "opacity-40"}`}>
                  <span className={`font-mono ${c.date === today ? "rounded bg-sky-400 px-1 text-black" : "text-white/70"}`}>{Number(c.date.slice(8))}</span>
                  <ul className="mt-1 space-y-0.5">
                    {items.slice(0, 3).map((o, i) => <li key={i} className="truncate text-[11px] text-white/85"><span className="text-amber-300">{o.allDay ? "●" : o.time}</span> {o.title}</li>)}
                    {items.length > 3 ? <li className="text-[11px] text-white/50">+{items.length - 3} more</li> : null}
                  </ul>
                </Link>
              );
            })}
          </div>
        </section>
        <aside className="space-y-4">
          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <h2 className="font-serif text-xl">{longDate(sel)}</h2>
            {(selIdx[sel] ?? []).length ? <ul className="mt-2">{selIdx[sel].map((o, i) => <Item key={i} o={o} />)}</ul> : <p className="mt-2 text-sm text-white/60">Nothing on this day.</p>}
          </section>
          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <h2 className="font-serif text-xl">Next 14 days</h2>
            {upcoming.length ? upcoming.map((d) => (
              <div key={d} className="mt-3"><p className="font-mono text-[11px] uppercase tracking-wider text-white/50">{longDate(d)}</p><ul>{upIdx[d].map((o, i) => <Item key={i} o={o} />)}</ul></div>
            )) : <p className="mt-2 text-sm text-white/60">Nothing in the next two weeks.</p>}
          </section>
          <section className="space-y-1.5 text-xs text-white/55" aria-label="Calendar feeds">
            {cal.feeds.map((f, i) => f.ok
              ? <p key={i}>Observed · read <span className="text-white/80">{f.label}</span> live from Google Calendar at {toNewYork(cal.fetchedAt).time} New York time ({f.events} {f.events === 1 ? "entry" : "entries"}).</p>
              : <p key={i} className="text-amber-200" role="status"><span className="text-white/80">{f.label}</span> couldn&apos;t be read. {feedAdvice(f)}</p>)}
            {readOk.length && monthEmpty ? (
              <p className="text-white/70">Nothing in {MONTHS[m - 1]} on {readOk.length === 1 ? "this calendar" : "these calendars"}. Google gives each calendar its own secret address, so events kept on another calendar (for example Work or Gym) only show when that calendar&apos;s &quot;Secret address in iCal format&quot; is added to MENTOR_ICS_URL too, separated by a comma.</p>
            ) : null}
            <p>Times are New York time.</p>
          </section>
        </aside>
      </div>
    </main>
  );
}
