import "server-only";
import { ICS_MAX_BYTES, parseIcs, type IcsEvent } from "./ics";
import { ICS_URL_ENV } from "./session";
import { feedKind, feedLabel, feedList, type FeedStatus } from "./feeds";
import { icalCalendarId, loadGoogle, refreshAccess, type GoogleConfig } from "./google";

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

export type CalendarOptions = { env?: Record<string, string | undefined>; google?: { config: GoogleConfig; refreshToken: string } | null; from?: string; to?: string };

/** Fetch the owner's calendars on the server: through Google when signed in with Google, and from any private iCal
 *  feeds in MENTOR_ICS_URL. The addresses and tokens never reach the browser or the logs. */
export async function loadCalendar(opts: CalendarOptions = {}): Promise<CalendarLoad> {
  const env = opts.env ?? process.env;
  const listed = feedList(env[ICS_URL_ENV]), bad = listed.bad;
  const readViaApi = new Set<string>(), apiIndex = new Map<string, number>();
  const feeds: FeedStatus[] = [];
  const events: IcsEvent[] = [];
  const g = opts.google && opts.from && opts.to ? opts.google : null;
  if (g) {
    const token = await refreshAccess(g.config, g.refreshToken);
    const got = token ? await loadGoogle(token, opts.from!, opts.to!) : { events: [], calendars: [], problem: "expired" as const };
    if (got.problem) feeds.push({ ok: false, label: "Google Calendar", kind: "google-api", problem: got.problem === "denied" ? "google_denied" : got.problem === "expired" ? "google_expired" : "unreachable" });
    for (const c of got.calendars) feeds.push(c.ok ? { ok: true, label: c.label, kind: "google-api", events: c.events }
      : { ok: false, label: c.label, kind: "google-api", problem: c.incomplete ? "google_incomplete" : c.status === 403 ? "google_denied" : c.status === 401 ? "google_expired" : "http_error", ...(c.status ? { status: c.status } : {}) });
    if (got.tooMany) feeds.push({ ok: false, label: "Google Calendar", kind: "google-api", problem: "google_too_many" });
    for (const e of got.events) events.push(e); // one at a time: a spread of this many arguments can overflow the call stack
    // a Google calendar already read through the API is not read again from its iCal address; a failed or cut-off one still falls back to it
    got.calendars.forEach((c, i) => { if (c.ok) readViaApi.add(c.id.toLowerCase()); else apiIndex.set(c.id.toLowerCase(), i); });
  }
  if (!listed.urls.length && !g) feeds.push({ ok: false, label: "calendar", kind: null, problem: bad ? "bad_address" : "not_configured" });
  else if (bad) feeds.push({ ok: false, label: "one entry", kind: null, problem: "bad_address" });
  const urls = listed.urls.filter((u) => { const id = icalCalendarId(u); return !id || !readViaApi.has(id); });
  const got = await Promise.all(urls.map((u, i) => loadOne(u, i)));
  // where the iCal fallback for a cut-off Google calendar worked, it replaces that calendar's partial API entries
  const replaced = new Set<string>();
  urls.forEach((u, i) => { const id = icalCalendarId(u), k = id === null ? undefined : apiIndex.get(id); if (k !== undefined && got[i].status.ok) replaced.add(`g${k}|`); });
  if (replaced.size) { let w = 0; for (const e of events) if (!replaced.has(e.uid.slice(0, e.uid.indexOf("|") + 1))) events[w++] = e; events.length = w; } // one stable pass
  const many = feeds.filter((f) => f.ok).length + got.filter((x) => x.status.ok).length > 1;
  // with more than one calendar, every entry names the calendar it came from
  if (many) { const one = feeds.find((f) => f.ok)?.label; for (let k = 0; k < events.length; k++) if (!events[k].source && one) events[k] = { ...events[k], source: one }; }
  got.forEach((x, i) => { feeds.push(x.status); const source = x.status.ok && many ? x.status.label : undefined; for (const e of x.events) events.push({ ...e, uid: `${i}|${e.uid}`, source }); });
  // one line per request for the owner's Vercel logs: kinds, counts and problems only, never an address, a token or an event
  console.info(`[mentor] google=${g ? 1 : 0} feeds=${urls.length} bad=${bad} ` + feeds.map((f) => (f.ok ? `${f.kind}:ok:${f.events}` : `${f.kind ?? "-"}:${f.problem}${f.status ? `:${f.status}` : ""}`)).join(" "));
  return { events, feeds, fetchedAt: new Date() };
}
