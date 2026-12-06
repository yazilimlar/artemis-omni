import "server-only";
import { ICS_MAX_BYTES, parseIcs, type IcsEvent } from "./ics";
import { ICS_URL_ENV } from "./session";

export type CalendarLoad = { ok: true; events: IcsEvent[]; fetchedAt: Date } | { ok: false; reason: "not_configured" | "unreachable" | "unreadable" };

/** Fetch the owner's private iCal feed on the server. The address stays in MENTOR_ICS_URL and never reaches the browser. */
export async function loadCalendar(env: Record<string, string | undefined> = process.env): Promise<CalendarLoad> {
  const raw = env[ICS_URL_ENV];
  let url: URL;
  try { url = new URL(raw ?? ""); } catch { return { ok: false, reason: "not_configured" }; }
  if (url.protocol !== "https:") return { ok: false, reason: "not_configured" };
  let text: string;
  try {
    const res = await fetch(url, { cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(8000), headers: { Accept: "text/calendar" } });
    if (!res.ok) return { ok: false, reason: "unreachable" };
    text = await res.text();
  } catch { return { ok: false, reason: "unreachable" }; }
  if (text.length > ICS_MAX_BYTES || !/BEGIN:VCALENDAR/i.test(text)) return { ok: false, reason: "unreadable" };
  try { return { ok: true, events: parseIcs(text).events, fetchedAt: new Date() }; } catch { return { ok: false, reason: "unreadable" }; }
}
