import "server-only";
import { ICS_MAX_BYTES, parseIcs, type IcsEvent } from "./ics";
import { ICS_URL_ENV } from "./session";
import { feedKind, feedLabel, feedList, type FeedStatus } from "./feeds";

export type CalendarLoad = { events: IcsEvent[]; feeds: FeedStatus[]; fetchedAt: Date };

async function loadOne(u: URL, i: number): Promise<{ events: IcsEvent[]; status: FeedStatus }> {
  const kind = feedKind(u);
  const fail = (problem: Extract<FeedStatus, { ok: false }>["problem"], status?: number) => ({ events: [], status: { ok: false as const, label: `calendar ${i + 1}`, kind, problem, status } });
  if (kind === "google-not-ical") return fail("not_ical");
  let text: string;
  try {
    const res = await fetch(u, { cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(8000), headers: { Accept: "text/calendar, */*;q=0.5" } });
    if (res.status === 404 || res.status === 403 || res.status === 401) return fail("not_found", res.status);
    if (!res.ok) return fail("http_error", res.status);
    text = await res.text();
  } catch { return fail("unreachable"); }
  if (text.length > ICS_MAX_BYTES) return fail("too_big");
  if (!/BEGIN:VCALENDAR/i.test(text)) return fail("not_calendar");
  const label = feedLabel(text, i);
  try {
    const events = parseIcs(text).events;
    return { events, status: { ok: true, label, kind, events: events.length } };
  } catch { return { events: [], status: { ok: false, label, kind, problem: "not_calendar" } }; }
}

/** Fetch the owner's private iCal feeds on the server. The addresses stay in MENTOR_ICS_URL and never reach the browser or the logs. */
export async function loadCalendar(env: Record<string, string | undefined> = process.env): Promise<CalendarLoad> {
  const { urls, bad } = feedList(env[ICS_URL_ENV]);
  const feeds: FeedStatus[] = [];
  const events: IcsEvent[] = [];
  if (!urls.length) feeds.push({ ok: false, label: "calendar", kind: null, problem: bad ? "bad_address" : "not_configured" });
  else if (bad) feeds.push({ ok: false, label: "one entry", kind: null, problem: "bad_address" });
  const got = await Promise.all(urls.map((u, i) => loadOne(u, i)));
  got.forEach((g, i) => { feeds.push(g.status); const source = g.status.ok && urls.length > 1 ? g.status.label : undefined; for (const e of g.events) events.push({ ...e, uid: `${i}|${e.uid}`, source }); });
  // one line per request for the owner's Vercel logs: kinds, counts and problems only, never an address or an event
  console.info(`[mentor] feeds=${urls.length} bad=${bad} ` + feeds.map((f) => (f.ok ? `${f.kind}:ok:${f.events}` : `${f.kind ?? "-"}:${f.problem}${f.status ? `:${f.status}` : ""}`)).join(" "));
  return { events, feeds, fetchedAt: new Date() };
}
