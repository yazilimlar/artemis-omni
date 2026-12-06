// Pure helpers for the /go/mentor calendar feeds: reading MENTOR_ICS_URL, recognising what kind of
// Google Calendar address was pasted, and turning a failure into plain advice. No I/O, no secrets kept.

export const MAX_FEEDS = 12;

export type FeedKind = "google-secret" | "google-public" | "google-not-ical" | "ics" | "google-api";
export type FeedProblem = "not_configured" | "bad_address" | "not_ical" | "not_found" | "http_error" | "unreachable" | "not_calendar" | "too_big" | "google_expired" | "google_denied" | "google_incomplete" | "google_too_many";
export type FeedStatus =
  | { ok: true; label: string; kind: FeedKind; events: number }
  | { ok: false; label: string; kind: FeedKind | null; problem: FeedProblem; status?: number };

/** Read MENTOR_ICS_URL: one address, or several separated by commas, spaces or new lines (one per Google calendar).
 * Stray quotes are removed and webcal:// becomes https://. Anything that is not an https address is reported, never fetched. */
export function feedList(raw: string | undefined): { urls: URL[]; bad: number } {
  const urls: URL[] = [];
  let bad = 0;
  for (const piece of (raw ?? "").split(/[\s,]+/)) {
    const s = piece.trim().replace(/^["'<]+|["'>]+$/g, "");
    if (!s) continue;
    let u: URL;
    try { u = new URL(s.replace(/^webcals?:\/\//i, "https://")); } catch { bad++; continue; }
    if (u.protocol !== "https:" || !u.hostname.includes(".")) { bad++; continue; }
    if (urls.length < MAX_FEEDS && !urls.some((x) => x.href === u.href)) urls.push(u);
  }
  return { urls, bad };
}

/** What kind of address this is. Google gives every calendar its own "Secret address in iCal format"
 * (…/ical/<calendar>/private-<key>/basic.ics); the public one only works for calendars made public. */
export function feedKind(u: URL): FeedKind {
  if (!/(^|\.)calendar\.google\.com$|(^|\.)google\.com$/i.test(u.hostname)) return "ics";
  if (!/\/ical\//i.test(u.pathname) || !/\.ics$/i.test(u.pathname)) return "google-not-ical";
  return /\/private-[^/]+\//i.test(u.pathname) ? "google-secret" : "google-public";
}

/** A short name for a feed that never reveals its address: the calendar's own name, else "calendar 2". */
export function feedLabel(text: string | null, i: number): string {
  const name = text ? /^X-WR-CALNAME[^:]*:(.*)$/im.exec(text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, ""))?.[1] : null;
  const clean = name?.replace(/\\([,;\\])/g, "$1").trim().slice(0, 60);
  return clean || `calendar ${i + 1}`;
}

/** One line of plain advice for a feed that could not be read. */
export function feedAdvice(s: Extract<FeedStatus, { ok: false }>): string {
  switch (s.problem) {
    case "not_configured": return "No calendar address is set in MENTOR_ICS_URL yet.";
    case "bad_address": return "MENTOR_ICS_URL holds something that isn't an https address. Paste the calendar's \"Secret address in iCal format\".";
    case "not_ical": return "This is a Google Calendar link, but not its iCal feed. Use the \"Secret address in iCal format\" (it ends in basic.ics).";
    case "not_found":
      return s.kind === "google-public"
        ? "Google refused the public address because the calendar isn't public. Use the \"Secret address in iCal format\" instead."
        : "Google says this address doesn't exist (it may have been reset). Copy the \"Secret address in iCal format\" again.";
    case "http_error": return `The calendar server answered with an error (${s.status ?? "?"}). Reload to try again.`;
    case "unreachable": return "The calendar server didn't answer in time. Reload to try again.";
    case "not_calendar": return "The address answered, but not with a calendar. Use the \"Secret address in iCal format\".";
    case "too_big": return "This calendar is larger than 5 MB, so it was skipped.";
    case "google_expired": return "Google no longer accepts this sign-in. Lock the page and sign in with Google again.";
    case "google_denied": return "Google refused to share this calendar. Sign in with Google again and tick the calendar permission.";
    case "google_too_many": return "More calendars are ticked in Google Calendar than the page reads (12), so some are left out. Untick the ones you don't need here.";
    case "google_incomplete": return "This calendar holds more entries in this stretch than the page reads at once (25,000), so some are missing.";
  }
}
