// iCalendar (RFC 5545 subset) parsing and recurrence expansion for /go/mentor.
// Pure functions, no I/O. Each time keeps its source zone (UTC, an IANA TZID, or floating);
// recurrences expand in that zone's wall time and every occurrence is then converted to New York time.

export type IcsTime = { date: string; time: string | null; tz: string | null };
export type IcsEvent = {
  uid: string; title: string; location: string; start: IcsTime; end: IcsTime | null;
  rrule: Record<string, string> | null; exdates: IcsTime[]; recurrenceId: IcsTime | null; cancelled: boolean;
  source?: string; // which calendar the event came from, when several are shown
};
export type Occurrence = { uid: string; title: string; location: string; date: string; time: string | null; end: string | null; allDay: boolean; source?: string; endDate?: string; mins?: number }; // endDate: set when a timed entry ends on a later New York date; mins: its real length in minutes, which can differ from the clock difference across a clock change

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
export function dayDiff(a: string, b: string): number { return Math.round((+new Date(`${b}T00:00:00Z`) - +new Date(`${a}T00:00:00Z`)) / 864e5); }
export function isLeap(y: number): boolean { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
export function daysInMonth(y: number, m: number): number { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
export function weekdayMon0(s: string): number { return (new Date(`${s}T00:00:00Z`).getUTCDay() + 6) % 7; }

// ---------- time zones ----------
const FMT = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string): Intl.DateTimeFormat | null {
  if (FMT.has(tz)) return FMT.get(tz)!;
  try { const f = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }); FMT.set(tz, f); return f; }
  catch { return null; }
}
export function isKnownZone(tz: string): boolean { return fmt(tz) !== null; }
/** Wall date and time of an instant in a zone. */
export function wallIn(ms: number, tz: string): { date: string; time: string } {
  const p = Object.fromEntries(fmt(tz)!.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
const wallMs = (date: string, time: string) => { const [y, m, d] = date.split("-").map(Number), [h, mi] = time.split(":").map(Number); return Date.UTC(y, m - 1, d, h, mi); };
/** The instant whose wall time in `tz` is date/time (DST gaps resolve forward, overlaps to the first). */
export function zonedToUtc(date: string, time: string, tz: string): number {
  const guess = wallMs(date, time);
  const off = (ms: number) => { const w = wallIn(ms, tz); return wallMs(w.date, w.time) - ms; };
  const o1 = off(guess), u1 = guess - o1, o2 = off(u1);
  return o1 === o2 ? u1 : guess - o2;
}
/** Instant of a parsed time, or null for floating and all-day values. */
export function instantOf(t: IcsTime): number | null {
  if (!t.time || !t.tz) return null;
  return t.tz === "UTC" ? wallMs(t.date, t.time) : zonedToUtc(t.date, t.time, t.tz);
}
export function toNewYork(d: Date): { date: string; time: string } { return wallIn(+d, TIME_ZONE); }
/** A source-zone occurrence expressed in New York time. */
export function nyOf(date: string, time: string | null, tz: string | null): { date: string; time: string | null } {
  if (!time || !tz) return { date, time };
  return toNewYork(new Date(instantOf({ date, time, tz })!));
}
/** The wall date of `t` in the zone `tz` (for matching EXDATE and RECURRENCE-ID to their series). */
function dateInZone(t: IcsTime, tz: string | null): string {
  const ms = instantOf(t);
  if (ms === null || !tz || t.tz === tz) return t.date;
  return tz === "UTC" ? new Date(ms).toISOString().slice(0, 10) : wallIn(ms, tz).date;
}

// ---------- parsing ----------
export function unfold(text: string): string { return text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, ""); }
const unescapeText = (v: string) => v.replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();

export function icsTime(params: string, value: string): IcsTime | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z?))?$/.exec(value.trim());
  if (!m) return null;
  const date = `${m[1]}-${m[2]}-${m[3]}`;
  if (!isCivilDate(date)) return null;
  if (!m[4] || /VALUE=DATE(?!-)/i.test(params)) return { date, time: null, tz: null };
  const time = `${m[4]}:${m[5]}`;
  if (m[7] === "Z") return { date, time, tz: "UTC" };
  const tzid = /(?:^|;)TZID=("?)([^";]+)\1/i.exec(params)?.[2] ?? null;
  return { date, time, tz: tzid && isKnownZone(tzid) ? tzid : null }; // unknown zone names are kept as written (floating)
}

export function parseIcs(text: string): { events: IcsEvent[]; skipped: number } {
  if (text.length > ICS_MAX_BYTES) throw new Error("calendar larger than 5 MB");
  const events: IcsEvent[] = [];
  let cur: (Omit<IcsEvent, "start"> & { start: IcsTime | null }) | null = null, skipped = 0, depth = 0;
  for (const raw of unfold(text).split("\n")) {
    const line = raw.trimEnd();
    if (!line) continue;
    if (/^BEGIN:VEVENT$/i.test(line)) { cur = { uid: "", title: "", location: "", start: null, end: null, rrule: null, exdates: [], recurrenceId: null, cancelled: false }; depth = 0; continue; }
    if (!cur) continue;
    if (/^BEGIN:/i.test(line)) { depth++; continue; }
    if (/^END:VEVENT$/i.test(line) && depth === 0) {
      const start = cur.start ?? (cur.recurrenceId && cur.cancelled ? cur.recurrenceId : null); // a cancelled instance may carry only RECURRENCE-ID
      if (start) events.push({ ...cur, start }); else skipped++;
      cur = null; continue;
    }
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
      case "DTSTART": { const t = icsTime(params, value); if (t) cur.start = t; break; }
      case "DTEND": cur.end = icsTime(params, value); break;
      case "RECURRENCE-ID": cur.recurrenceId = icsTime(params, value); break;
      case "RRULE": cur.rrule = Object.fromEntries(value.split(";").map((kv) => kv.split("=")).filter((kv) => kv.length === 2).map(([k, v]) => [k.toUpperCase(), v.toUpperCase()])); break;
      case "EXDATE": for (const v of value.split(",")) { const t = icsTime(params, v); if (t) cur.exdates.push(t); } break;
    }
  }
  for (const e of events) { if (!e.title) e.title = "(untitled)"; if (!e.uid) e.uid = `${e.start.date}T${e.start.time ?? ""}|${e.title}`; }
  return { events, skipped };
}

// ---------- recurrence (in the source zone's wall dates) ----------
const DOW: Record<string, number> = { MO: 0, TU: 1, WE: 2, TH: 3, FR: 4, SA: 5, SU: 6 };
const nums = (s: string | undefined) => (s ? s.split(",").map((x) => parseInt(x, 10)).filter((x) => Number.isFinite(x) && x !== 0) : []);
/** Days of month y-m selected by BYMONTHDAY, BYDAY (with or without ordinals) and BYSETPOS; `fallbackDay` when none are given. */
export function monthCandidates(y: number, m: number, R: Record<string, string>, fallbackDay: number): number[] {
  const dim = daysInMonth(y, m);
  let days: number[] | null = null;
  const md = nums(R.BYMONTHDAY);
  if (md.length) days = [...new Set(md.map((d) => (d > 0 ? d : dim + d + 1)).filter((d) => d >= 1 && d <= dim))];
  if (R.BYDAY) {
    const byday = new Set<number>();
    for (const part of R.BYDAY.split(",")) {
      const p = /^([+-]?\d{1,2})?(MO|TU|WE|TH|FR|SA|SU)$/.exec(part.trim());
      if (!p) continue;
      const wd = DOW[p[2]], hits: number[] = [];
      for (let d = 1; d <= dim; d++) if (weekdayMon0(mk(y, m, d)) === wd) hits.push(d);
      if (p[1]) { const n = +p[1], d = n > 0 ? hits[n - 1] : hits[hits.length + n]; if (d) byday.add(d); } else hits.forEach((d) => byday.add(d));
    }
    days = days ? days.filter((d) => byday.has(d)) : [...byday];
  }
  if (!days) days = fallbackDay <= dim ? [fallbackDay] : [];
  days.sort((a, b) => a - b);
  const pos = nums(R.BYSETPOS);
  if (pos.length) days = [...new Set(pos.map((p) => (p > 0 ? days![p - 1] : days![days!.length + p])).filter((d): d is number => d !== undefined))].sort((a, b) => a - b);
  return days;
}

/** Start dates (source-zone wall dates) of one event inside [from, to], inclusive, at most `max`. */
export function occurrences(ev: IcsEvent, from: string, to: string, max = 1000): string[] {
  const out: string[] = [], start = ev.start.date, R = ev.rrule, tz = ev.start.time ? ev.start.tz : null;
  const ex = new Set(ev.exdates.map((t) => dateInZone(t, tz)));
  const push = (d: string) => { if (d >= from && d <= to && !ex.has(d)) out.push(d); };
  if (!R) { push(start); return out; }
  const freq = R.FREQ || "", iv = Math.max(1, parseInt(R.INTERVAL || "1", 10) || 1);
  const count = R.COUNT ? parseInt(R.COUNT, 10) : Infinity;
  let until: string | null = null;
  if (R.UNTIL && /^\d{8}/.test(R.UNTIL)) { const u = icsTime("", R.UNTIL); if (u) until = dateInZone(u, tz); }
  const end = until && until < to ? until : to;
  let n = 0, guard = 0;
  const emit = (d: string) => { if (d < start) return true; if (d > end || n >= count) return false; n++; push(d); return out.length < max; };
  const [y0, m0, d0] = start.split("-").map(Number);
  const months = nums(R.BYMONTH).filter((x) => x >= 1 && x <= 12);
  if (freq === "DAILY") {
    const days = R.BYDAY ? new Set(R.BYDAY.split(",").map((x) => DOW[x.slice(-2)]).filter((x) => x !== undefined)) : null;
    for (let d = start; guard++ < 60000; d = addDays(d, iv)) {
      if (days && !days.has(weekdayMon0(d))) { if (d > end) break; continue; }
      if (months.length && !months.includes(+d.slice(5, 7))) { if (d > end) break; continue; }
      if (!emit(d)) break;
    }
  } else if (freq === "WEEKLY") {
    const wkst = DOW[R.WKST || "MO"] ?? 0;
    const rel = (wd: number) => (wd - wkst + 7) % 7;
    const offs = (R.BYDAY ? R.BYDAY.split(",").map((x) => DOW[x.slice(-2)]).filter((x) => x !== undefined) : [weekdayMon0(start)]).map(rel).sort((a, b) => a - b);
    for (let wk = addDays(start, -rel(weekdayMon0(start))); guard++ < 9000; wk = addDays(wk, 7 * iv)) {
      if (wk > end) break;
      let go = true; for (const o of offs) { if (!emit(addDays(wk, o))) { go = false; break; } }
      if (!go) break;
    }
  } else if (freq === "MONTHLY") {
    for (let k = 0; guard++ < 4000; k += iv) {
      const t = m0 - 1 + k, y = y0 + Math.floor(t / 12), m = (t % 12) + 1;
      if (mk(y, m, 1) > end) break;
      if (months.length && !months.includes(m)) continue;
      let go = true; for (const d of monthCandidates(y, m, R, d0)) { if (!emit(mk(y, m, d))) { go = false; break; } }
      if (!go) break;
    }
  } else if (freq === "YEARLY") {
    const ms = months.length ? months : [m0], filtered = !!(R.BYDAY || R.BYMONTHDAY);
    for (let y = y0; guard++ < 600; y += iv) {
      if (mk(y, 1, 1) > end) break;
      let go = true;
      for (const m of ms) {
        const days = filtered ? monthCandidates(y, m, R, d0) : m === 2 && d0 === 29 && !isLeap(y) ? [] : d0 <= daysInMonth(y, m) ? [d0] : [];
        for (const d of days) { if (!emit(mk(y, m, d))) { go = false; break; } }
        if (!go) break;
      }
      if (!go) break;
    }
  } else push(start); // HOURLY and finer, or unknown: first occurrence only
  return out;
}

/** Occurrences in [from, to] (New York dates), grouped by date. Moved or cancelled instances (RECURRENCE-ID) replace their series date; all-day events span to DTEND. */
const MAX_OVERLAP_DAYS = 3660; // a timed entry longer than ten years is read as a data error, not looked back to
/** Occurrences by New York date inside [from, to]. With `overlapping`, a timed entry that starts before `from` but is still
 *  running on `from` is kept too, under its own start date, so a caller can block the days it covers. */
export function calendarIndex(events: IcsEvent[], from: string, to: string, opts: { overlapping?: boolean } = {}): Record<string, Occurrence[]> {
  const masters = new Map<string, IcsEvent>();
  for (const e of events) if (!e.recurrenceId) masters.set(e.uid, e);
  const moved = new Map<string, Set<string>>();
  for (const e of events) if (e.recurrenceId) {
    const m = masters.get(e.uid), tz = m && m.start.time ? m.start.tz : e.recurrenceId.tz;
    (moved.get(e.uid) ?? moved.set(e.uid, new Set()).get(e.uid)!).add(dateInZone(e.recurrenceId, tz));
  }
  const idx: Record<string, Occurrence[]> = {};
  for (const e of events) {
    if (e.cancelled) continue;
    const skip = e.recurrenceId ? null : moved.get(e.uid);
    const allDay = !e.start.time, tz = allDay ? null : e.start.tz;
    const span = allDay && e.end && e.end.date > e.start.date ? dayDiff(e.start.date, e.end.date) : 1;
    const durMin = !allDay && e.end && e.end.time ? (() => { const a = instantOf(e.start) ?? wallMs(e.start.date, e.start.time!), b = instantOf(e.end!) ?? wallMs(e.end!.date, e.end!.time!); return Math.max(0, Math.round((b - a) / 60000)); })() : null;
    // expand one day wider on each side: converting to New York can move a date across midnight
    // with `overlapping`, each timed entry looks back only as far as its own length reaches, so unrelated series keep their window
    const back = opts.overlapping && durMin !== null ? Math.min(Math.ceil(durMin / 1440), MAX_OVERLAP_DAYS) : 0;
    const lo = addDays(from, -(span - 1) - 1 - back), hi = addDays(to, 1);
    for (const d0 of occurrences(e.rrule && !e.recurrenceId ? e : { ...e, rrule: null }, lo, hi)) {
      if (skip && skip.has(d0)) continue;
      if (allDay) {
        const k0 = Math.max(0, dayDiff(d0, from)), k1 = Math.min(span - 1, dayDiff(d0, to));
        for (let k = k0; k <= k1; k++) (idx[addDays(d0, k)] ||= []).push({ uid: e.uid, title: e.title, location: e.location, date: addDays(d0, k), time: null, end: null, allDay: true, source: e.source });
        continue;
      }
      const ny = nyOf(d0, e.start.time, tz);
      if (ny.date > to || (ny.date < from && !back)) continue;
      let endTime: string | null = null, endDate: string | undefined;
      if (durMin !== null) { const startMs = instantOf({ date: d0, time: e.start.time, tz }); if (startMs !== null) { const en = toNewYork(new Date(startMs + durMin * 60000)); endTime = en.time; if (en.date > ny.date) endDate = en.date; } else { const iso = new Date(wallMs(d0, e.start.time!) + durMin * 60000).toISOString(); endTime = iso.slice(11, 16); if (iso.slice(0, 10) > ny.date) endDate = iso.slice(0, 10); } } // floating times: wall-clock arithmetic
      if (ny.date < from && !(endDate && endDate >= from)) continue; // started earlier and already over
      (idx[ny.date] ||= []).push({ uid: e.uid, title: e.title, location: e.location, date: ny.date, time: ny.time, end: endTime, allDay: false, source: e.source, ...(endDate ? { endDate } : {}), ...(durMin !== null ? { mins: durMin } : {}) });
    }
  }
  for (const d in idx) idx[d].sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title));
  return idx;
}

export function monthGrid(year: number, month: number): { date: string; inMonth: boolean }[] {
  const first = mk(year, month, 1), start = addDays(first, -weekdayMon0(first));
  return Array.from({ length: 42 }, (_, i) => { const date = addDays(start, i); return { date, inMonth: date.slice(0, 7) === first.slice(0, 7) }; });
}
