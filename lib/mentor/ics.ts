// iCalendar (RFC 5545 subset) parsing and recurrence expansion for /go/mentor.
// Pure functions, no I/O. Ported from the MENS-001 CHRONOS import (workspace.mjs, v0.5).
// Times with Z convert to New York wall time; TZID and floating times are kept as written.

export type IcsTime = { date: string; time: string | null };
export type IcsEvent = {
  uid: string; title: string; location: string; start: IcsTime; end: IcsTime | null;
  rrule: Record<string, string> | null; exdates: string[]; recurrenceId: string | null; cancelled: boolean;
};
export type Occurrence = { uid: string; title: string; location: string; date: string; time: string | null; end: string | null; allDay: boolean };

export const ICS_MAX_BYTES = 5 * 1024 * 1024;
export const TIME_ZONE = "America/New_York";

const pad2 = (n: number) => String(n).padStart(2, "0");
const mk = (y: number, m: number, d: number) => `${y}-${pad2(m)}-${pad2(d)}`;

export function isCivilDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === s;
}
export function addDays(s: string, n: number): string { const d = new Date(`${s}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export function isLeap(y: number): boolean { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
export function daysInMonth(y: number, m: number): number { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
export function weekdayMon0(s: string): number { return (new Date(`${s}T00:00:00Z`).getUTCDay() + 6) % 7; }

const NY = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export function toNewYork(d: Date): IcsTime {
  const p = Object.fromEntries(NY.formatToParts(d).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

export function unfold(text: string): string { return text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, ""); }
const unescapeText = (v: string) => v.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();

export function icsTime(params: string, value: string, localize: (d: Date) => IcsTime = toNewYork): IcsTime | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z?))?$/.exec(value.trim());
  if (!m) return null;
  const date = `${m[1]}-${m[2]}-${m[3]}`;
  if (!isCivilDate(date)) return null;
  if (!m[4] || /VALUE=DATE(?!-)/i.test(params)) return { date, time: null };
  if (m[7] === "Z") return localize(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0))));
  return { date, time: `${m[4]}:${m[5]}` };
}

export function parseIcs(text: string, localize: (d: Date) => IcsTime = toNewYork): { events: IcsEvent[]; skipped: number } {
  if (text.length > ICS_MAX_BYTES) throw new Error("calendar larger than 5 MB");
  const events: IcsEvent[] = [];
  let cur: IcsEvent | null = null, skipped = 0, depth = 0;
  for (const raw of unfold(text).split("\n")) {
    const line = raw.trimEnd();
    if (!line) continue;
    if (/^BEGIN:VEVENT$/i.test(line)) { cur = { uid: "", title: "", location: "", start: null as unknown as IcsTime, end: null, rrule: null, exdates: [], recurrenceId: null, cancelled: false }; depth = 0; continue; }
    if (!cur) continue;
    if (/^BEGIN:/i.test(line)) { depth++; continue; }
    if (/^END:VEVENT$/i.test(line) && depth === 0) { if (cur.start) events.push(cur); else skipped++; cur = null; continue; }
    if (/^END:/i.test(line)) { depth = Math.max(0, depth - 1); continue; }
    if (depth) continue;
    const i = line.indexOf(":");
    if (i < 0) continue;
    const [name, ...ps] = line.slice(0, i).split(";");
    const params = ps.join(";"), value = line.slice(i + 1);
    switch (name.toUpperCase()) {
      case "UID": cur.uid = value.trim(); break;
      case "SUMMARY": cur.title = unescapeText(value); break;
      case "LOCATION": cur.location = unescapeText(value); break;
      case "STATUS": cur.cancelled = /^CANCELLED$/i.test(value.trim()); break;
      case "DTSTART": { const t = icsTime(params, value, localize); if (t) cur.start = t; break; }
      case "DTEND": cur.end = icsTime(params, value, localize); break;
      case "RECURRENCE-ID": { const t = icsTime(params, value, localize); cur.recurrenceId = t ? t.date : null; break; }
      case "RRULE": cur.rrule = Object.fromEntries(value.split(";").map((kv) => kv.split("=")).filter((kv) => kv.length === 2).map(([k, v]) => [k.toUpperCase(), v])); break;
      case "EXDATE": for (const v of value.split(",")) { const t = icsTime(params, v, localize); if (t) cur.exdates.push(t.date); } break;
    }
  }
  for (const e of events) { if (!e.title) e.title = "(untitled)"; if (!e.uid) e.uid = `${e.start.date}T${e.start.time ?? ""}|${e.title}`; }
  return { events, skipped };
}

const DOW: Record<string, number> = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 };
function nthWeekday(y: number, m: number, wd: number, n: number): string | null {
  const days: number[] = [];
  for (let d = 1; d <= daysInMonth(y, m); d++) if (weekdayMon0(mk(y, m, d)) === wd) days.push(d);
  const d = n > 0 ? days[n - 1] : days[days.length + n];
  return d ? mk(y, m, d) : null;
}

/** Start dates of one event inside [from, to] (inclusive), at most `max`. */
export function occurrences(ev: IcsEvent, from: string, to: string, max = 1000): string[] {
  const out: string[] = [], start = ev.start.date, R = ev.rrule, ex = new Set(ev.exdates);
  const push = (d: string) => { if (d >= from && d <= to && !ex.has(d)) out.push(d); };
  if (!R) { push(start); return out; }
  const freq = (R.FREQ || "").toUpperCase(), iv = Math.max(1, parseInt(R.INTERVAL || "1", 10) || 1);
  const count = R.COUNT ? parseInt(R.COUNT, 10) : Infinity;
  const until = R.UNTIL && /^\d{8}/.test(R.UNTIL) ? `${R.UNTIL.slice(0, 4)}-${R.UNTIL.slice(4, 6)}-${R.UNTIL.slice(6, 8)}` : null;
  const end = until && until < to ? until : to;
  let n = 0, guard = 0;
  const emit = (d: string) => { if (d < start) return true; if (d > end || n >= count) return false; n++; push(d); return out.length < max; };
  const [y0, m0, d0] = start.split("-").map(Number);
  if (freq === "DAILY") { for (let d = start; guard++ < 40000; d = addDays(d, iv)) if (!emit(d)) break; }
  else if (freq === "WEEKLY") {
    const by = (R.BYDAY ? R.BYDAY.split(",").map((x) => DOW[x.slice(-2).toUpperCase()]).filter((x) => x !== undefined) : [weekdayMon0(start)]).sort((a, b) => a - b);
    for (let wk = addDays(start, -weekdayMon0(start)); guard++ < 8000; wk = addDays(wk, 7 * iv)) {
      let go = true; for (const wd of by) { if (!emit(addDays(wk, wd))) { go = false; break; } }
      if (!go || wk > end) break;
    }
  } else if (freq === "MONTHLY") {
    const nth = R.BYDAY ? /^([+-]?\d)(MO|TU|WE|TH|FR|SA|SU)$/i.exec(R.BYDAY) : null;
    for (let k = 0; guard++ < 3000; k += iv) {
      const t = m0 - 1 + k, y = y0 + Math.floor(t / 12), m = (t % 12) + 1;
      if (mk(y, m, 1) > end) break;
      const d = nth ? nthWeekday(y, m, DOW[nth[2].toUpperCase()], +nth[1]) : d0 <= daysInMonth(y, m) ? mk(y, m, d0) : null;
      if (d && !emit(d)) break;
    }
  } else if (freq === "YEARLY") {
    for (let y = y0; guard++ < 500; y += iv) { if (mk(y, 1, 1) > end) break; if (m0 === 2 && d0 === 29 && !isLeap(y)) continue; if (!emit(mk(y, m0, d0))) break; }
  } else push(start);
  return out;
}

/** Occurrences in [from, to] grouped by date. Moved or cancelled instances (RECURRENCE-ID) replace the series date; all-day events span to DTEND. */
export function calendarIndex(events: IcsEvent[], from: string, to: string): Record<string, Occurrence[]> {
  const moved = new Map<string, Set<string>>();
  for (const e of events) if (e.recurrenceId) (moved.get(e.uid) ?? moved.set(e.uid, new Set()).get(e.uid)!).add(e.recurrenceId);
  const idx: Record<string, Occurrence[]> = {};
  for (const e of events) {
    if (e.cancelled) continue;
    const skip = e.recurrenceId ? null : moved.get(e.uid);
    const allDay = !e.start.time;
    const span = allDay && e.end && e.end.date > e.start.date ? Math.min(31, Math.round((+new Date(`${e.end.date}T00:00:00Z`) - +new Date(`${e.start.date}T00:00:00Z`)) / 864e5)) : 1;
    for (const d0 of occurrences(e.rrule && !e.recurrenceId ? e : { ...e, rrule: null }, addDays(from, -(span - 1)), to)) {
      if (skip && skip.has(d0)) continue;
      for (let k = 0; k < span; k++) {
        const d = addDays(d0, k); if (d < from || d > to) continue;
        (idx[d] ||= []).push({ uid: e.uid, title: e.title, location: e.location, date: d, time: e.start.time, end: e.end ? e.end.time : null, allDay });
      }
    }
  }
  for (const d in idx) idx[d].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title));
  return idx;
}

export function monthGrid(year: number, month: number): { date: string; inMonth: boolean }[] {
  const first = mk(year, month, 1), start = addDays(first, -weekdayMon0(first));
  return Array.from({ length: 42 }, (_, i) => { const date = addDays(start, i); return { date, inMonth: date.slice(0, 7) === first.slice(0, 7) }; });
}
