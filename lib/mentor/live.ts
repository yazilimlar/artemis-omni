// Shared pieces for the MENS live page at /go/mentor/app: who is signed in, the private response headers,
// and the day-by-day calendar payload the page reads. Pure apart from the session check, which reads the cookie.
import { COOKIE_NAME, configuredPassword, verifySession } from "./session";
import { TOKEN_COOKIE, googleConfig, openToken, verifyGoogleSession, type GoogleConfig } from "./google";
import { feedAdvice, type FeedStatus } from "./feeds";
import { addDays, calendarIndex, dayDiff, isCivilDate, toNewYork, type IcsEvent } from "./ics";

export const MAX_RANGE_DAYS = 400;

/** True only with a valid, unexpired session cookie, from the password or from Google sign-in (fails closed). */
export function signedIn(cookie: string | undefined, env: Record<string, string | undefined> = process.env): boolean {
  return verifySession(cookie, configuredPassword(env)) || verifyGoogleSession(cookie, googleConfig(env));
}
type Jar = { get(name: string): { value: string } | undefined };
export const cookieOf = (req: { cookies: Jar }) => req.cookies.get(COOKIE_NAME)?.value;
/** What the calendar loader needs to read through Google: present only in a valid Google session, while its sealed token opens. */
export function googleFor(jar: Jar, env: Record<string, string | undefined> = process.env): { config: GoogleConfig; refreshToken: string } | null {
  const config = googleConfig(env);
  // only a live Google session may use the stored token: a password session, or a Google session ended by a change to the list, may not
  const session = jar.get(COOKIE_NAME)?.value;
  if (!verifyGoogleSession(session, config)) return null;
  const refreshToken = openToken(config, jar.get(TOKEN_COOKIE)?.value, session);
  return config && refreshToken ? { config, refreshToken } : null;
}

/** Headers for anything personal or private: never cached by a shared cache, never indexed, no referrer. */
export const PRIVATE_HEADERS: Record<string, string> = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};
/** The MENS page runs its own inline script, reads only this origin, and may be framed only by /go/mentor. */
export const APP_CSP = [
  "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
  "connect-src 'self'", "font-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'self'",
].join("; ");

/** Read a requested range: two civil dates, in order, at most MAX_RANGE_DAYS long. */
export function parseRange(from: string | null, to: string | null): { from: string; to: string } | null {
  if (!from || !to || !isCivilDate(from) || !isCivilDate(to)) return null;
  const n = dayDiff(from, to);
  return n >= 0 && n < MAX_RANGE_DAYS ? { from, to } : null;
}

export type LiveDay = { title: string; time: string | null; end: string | null; allDay: boolean; location?: string; source?: string; endDate?: string; mins?: number; continued?: boolean };
export type LivePayload = {
  fetchedAt: string; readAt: string; timeZone: string;
  feeds: { label: string; ok: boolean; events?: number; advice?: string }[];
  days: Record<string, LiveDay[]>;
};
const ampm = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`; };

/** The page's payload: occurrences by New York date, without ids, plus one line per feed. Addresses never appear. */
export function livePayload(load: { events: IcsEvent[]; feeds: FeedStatus[]; fetchedAt: Date }, from: string, to: string): LivePayload {
  // keep bookings already under way when the range starts, so they still block their days; put() clips to the range
  const idx = calendarIndex(load.events, from, to, { overlapping: true }), days: Record<string, LiveDay[]> = {};
  const put = (d: string, x: LiveDay) => { if (d >= from && d <= to) (days[d] ||= []).push(x); };
  for (const [d, list] of Object.entries(idx)) for (const o of list) {
    const base = { title: o.title, ...(o.location ? { location: o.location } : {}), ...(o.source ? { source: o.source } : {}) };
    put(d, { ...base, time: o.time, end: o.end, allDay: o.allDay, ...(o.endDate ? { endDate: o.endDate } : {}), ...(o.mins !== undefined ? { mins: o.mins } : {}) });
    // a timed entry that runs into later days also blocks those days, from midnight, marked as continued
    if (o.endDate) for (let k = Math.max(1, dayDiff(d, from)), n = Math.min(dayDiff(d, o.endDate), dayDiff(d, to)); k <= n; k++) { /* every day of the booking inside the range */ const dd = addDays(d, k); if (dd === o.endDate && o.end === "00:00") break; /* DTEND is exclusive: ending at midnight leaves the next day free */ put(dd, { ...base, time: "00:00", end: dd === o.endDate ? o.end : "23:59", allDay: false, continued: true }); }
  }
  for (const d in days) days[d].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title));
  return {
    fetchedAt: load.fetchedAt.toISOString(),
    readAt: `${ampm(toNewYork(load.fetchedAt).time)} New York time`,
    timeZone: "America/New_York",
    feeds: load.feeds.map((f) => (f.ok ? { label: f.label, ok: true, events: f.events } : { label: f.label, ok: false, advice: feedAdvice(f) })),
    days,
  };
}
