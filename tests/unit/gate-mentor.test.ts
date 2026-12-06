import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { COOKIE_PATH, SESSION_MS, configuredPassword, issueSession, passwordMatches, verifySession } from "@/lib/mentor/session";
import { calendarIndex, occurrences, parseIcs, toNewYork, type IcsEvent } from "@/lib/mentor/ics";

// /go/mentor: server-side password gate in front of the owner's live calendar.
// These tests use made-up passwords and a made-up calendar; no real secret or event is in the repo.
const PW = "correct horse battery staple";

describe("mentor password gate", () => {
  it("stays shut when the password is missing or shorter than 12 characters", () => {
    expect(configuredPassword({})).toBeNull();
    expect(configuredPassword({ MENTOR_PASSWORD: "short" })).toBeNull();
    expect(configuredPassword({ MENTOR_PASSWORD: PW })).toBe(PW);
    expect(passwordMatches(PW, null)).toBe(false);
  });

  it("accepts only the exact password", () => {
    expect(passwordMatches(PW, PW)).toBe(true);
    for (const bad of ["", " " + PW, PW.toUpperCase(), null, undefined, 42]) expect(passwordMatches(bad, PW)).toBe(false);
  });

  it("issues sessions that verify, expire after 12 hours, and die when the password changes or the cookie is altered", () => {
    const now = Date.UTC(2026, 11, 6, 4, 0);
    const c = issueSession(PW, now);
    expect(verifySession(c, PW, now + 1000)).toBe(true);
    expect(verifySession(c, PW, now + SESSION_MS + 1)).toBe(false);
    expect(verifySession(c, PW + "!", now + 1000)).toBe(false);
    expect(verifySession(c.slice(0, -1) + (c.endsWith("A") ? "B" : "A"), PW, now + 1000)).toBe(false);
    const [exp, sig] = c.split(".");
    expect(verifySession(`${Number(exp) + 60_000}.${sig}`, PW, now + 1000)).toBe(false);
    expect(verifySession(undefined, PW, now)).toBe(false);
    expect(verifySession(c, null, now)).toBe(false);
    expect(COOKIE_PATH).toBe("/go/mentor");
  });

  it("checks the password before any calendar data is loaded, and keeps secrets out of the page", () => {
    const page = fs.readFileSync("app/go/mentor/page.tsx", "utf8");
    expect(page.indexOf("if (!signedIn(")).toBeGreaterThan(0);
    expect(page.indexOf("if (!signedIn(")).toBeLessThan(page.indexOf("await loadCalendar("));
    expect(page).toContain("noIndex: true");
    for (const f of ["app/go/mentor/page.tsx", "lib/mentor/session.ts", "lib/mentor/fetch-calendar.ts", "app/go/mentor/login/route.ts", "lib/mentor/google.ts", "app/go/mentor/google/route.ts", "app/go/mentor/google/callback/route.ts"]) {
      const src = fs.readFileSync(f, "utf8");
      expect(src).not.toMatch(/calendar\.google\.com\/calendar\/ical\/[^"`\s]+\/private-/);
      expect(src).not.toMatch(/"use client"/);
    }
  });
});

describe("mentor calendar parsing", () => {
  const ics = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT", "UID:a", "SUMMARY:Bid review\\, sample", "DTSTART:20261222T150000Z", "DTEND:20261222T160000Z", "END:VEVENT",
    "BEGIN:VEVENT", "UID:b", "SUMMARY:Weekly sync", "DTSTART;TZID=America/New_York:20261201T093000", "RRULE:FREQ=WEEKLY;BYDAY=TU;COUNT=4", "END:VEVENT",
    "BEGIN:VEVENT", "UID:b", "SUMMARY:Weekly sync (moved)", "RECURRENCE-ID;TZID=America/New_York:20261208T093000", "DTSTART;TZID=America/New_York:20261209T110000", "END:VEVENT",
    "BEGIN:VEVENT", "UID:c", "SUMMARY:Trip", "DTSTART;VALUE=DATE:20261226", "DTEND;VALUE=DATE:20261229", "END:VEVENT",
    "BEGIN:VEVENT", "UID:d", "SUMMARY:Cancelled thing", "STATUS:CANCELLED", "DTSTART:20261223T150000Z", "END:VEVENT",
    "BEGIN:VEVENT", "UID:e", "SUMMARY:Summer call", "DTSTART:20260715T150000Z", "BEGIN:VALARM", "TRIGGER:-PT10M", "END:VALARM", "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const { events } = parseIcs(ics);

  it("converts UTC times to New York time across daylight saving", () => {
    expect(toNewYork(new Date(Date.UTC(2026, 11, 22, 15))).time).toBe("10:00");
    expect(toNewYork(new Date(Date.UTC(2026, 6, 15, 15))).time).toBe("11:00");
    expect(events.find((e) => e.uid === "a")!.start).toEqual({ date: "2026-12-22", time: "15:00", tz: "UTC" });
    expect(calendarIndex(events, "2026-12-22", "2026-12-22")["2026-12-22"].find((o) => o.uid === "a")).toMatchObject({ time: "10:00", end: "11:00" });
    expect(events.find((e) => e.uid === "a")!.title).toBe("Bid review, sample");
  });

  it("expands repeats, moves edited instances, spans all-day trips and drops cancelled events", () => {
    expect(occurrences(events.find((e) => e.uid === "b" && !e.recurrenceId)!, "2026-12-01", "2026-12-31")).toEqual(["2026-12-01", "2026-12-08", "2026-12-15", "2026-12-22"]);
    const idx = calendarIndex(events, "2026-12-01", "2026-12-31");
    expect(idx["2026-12-08"]).toBeUndefined();
    expect(idx["2026-12-09"].map((o) => o.title)).toEqual(["Weekly sync (moved)"]);
    expect(Object.keys(idx).filter((d) => idx[d].some((o) => o.title === "Trip"))).toEqual(["2026-12-26", "2026-12-27", "2026-12-28"]);
    expect(idx["2026-12-23"]).toBeUndefined();
    expect(idx["2026-12-22"].map((o) => o.time)).toEqual(["09:30", "10:00"]);
  });

  const ev = (lines: string[]) => parseIcs(["BEGIN:VCALENDAR", "BEGIN:VEVENT", ...lines, "END:VEVENT", "END:VCALENDAR"].join("\r\n")).events;
  const times = (es: IcsEvent[], from: string, to: string) => { const i = calendarIndex(es, from, to); return Object.keys(i).sort().map((d) => `${d} ${i[d].map((o) => o.time ?? "all").join(",")}`); };

  it("keeps the source time zone: other zones convert to New York, and UTC series follow daylight saving", () => {
    expect(times(ev(["UID:la", "SUMMARY:LA call", "DTSTART;TZID=America/Los_Angeles:20261210T090000"]), "2026-12-01", "2026-12-31")).toEqual(["2026-12-10 12:00"]);
    expect(times(ev(["UID:ist", "SUMMARY:Istanbul", "DTSTART;TZID=Europe/Istanbul:20261210T010000"]), "2026-12-01", "2026-12-31")).toEqual(["2026-12-09 17:00"]);
    const z = ev(["UID:z", "SUMMARY:UTC series", "DTSTART:20260305T150000Z", "RRULE:FREQ=WEEKLY;COUNT=2"]);
    expect(times(z, "2026-03-01", "2026-03-31")).toEqual(["2026-03-05 10:00", "2026-03-12 11:00"]);
    const ny = ev(["UID:n", "SUMMARY:NY series", "DTSTART;TZID=America/New_York:20260305T100000", "RRULE:FREQ=WEEKLY;COUNT=2"]);
    expect(times(ny, "2026-03-01", "2026-03-31")).toEqual(["2026-03-05 10:00", "2026-03-12 10:00"]);
  });

  it("keeps a far-back window from crowding out other dates", () => {
    const d = ev(["UID:d", "SUMMARY:Daily", "DTSTART;TZID=America/New_York:20180101T080000", "RRULE:FREQ=DAILY"]);
    expect(times(d, "2026-12-06", "2026-12-07")).toEqual(["2026-12-06 08:00", "2026-12-07 08:00"]);
  });

  it("honours a cancelled instance that carries only RECURRENCE-ID", () => {
    const es = parseIcs(["BEGIN:VCALENDAR", "BEGIN:VEVENT", "UID:w", "SUMMARY:Sync", "DTSTART;TZID=America/New_York:20261201T093000", "RRULE:FREQ=WEEKLY;COUNT=3", "END:VEVENT",
      "BEGIN:VEVENT", "UID:w", "RECURRENCE-ID;TZID=America/New_York:20261208T093000", "STATUS:CANCELLED", "END:VEVENT", "END:VCALENDAR"].join("\r\n")).events;
    expect(times(es, "2026-12-01", "2026-12-31")).toEqual(["2026-12-01 09:30", "2026-12-15 09:30"]);
  });

  it("anchors weekly intervals to WKST", () => {
    const e = ev(["UID:k", "SUMMARY:Bi", "DTSTART;VALUE=DATE:20261206", "RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,TU;WKST=SU;COUNT=4"])[0];
    expect(occurrences(e, "2026-12-01", "2027-01-31")).toEqual(["2026-12-06", "2026-12-08", "2026-12-20", "2026-12-22"]);
  });

  it("applies BYDAY, BYSETPOS and BYMONTHDAY in monthly and yearly rules", () => {
    const last = ev(["UID:l", "SUMMARY:Last Monday", "DTSTART;VALUE=DATE:20261026", "RRULE:FREQ=MONTHLY;BYDAY=MO;BYSETPOS=-1;COUNT=3"])[0];
    expect(occurrences(last, "2026-01-01", "2027-12-31")).toEqual(["2026-10-26", "2026-11-30", "2026-12-28"]);
    const eom = ev(["UID:e", "SUMMARY:Month end", "DTSTART;VALUE=DATE:20261231", "RRULE:FREQ=MONTHLY;BYMONTHDAY=-1;COUNT=3"])[0];
    expect(occurrences(eom, "2026-01-01", "2027-12-31")).toEqual(["2026-12-31", "2027-01-31", "2027-02-28"]);
    const tg = ev(["UID:t", "SUMMARY:Thanksgiving", "DTSTART;VALUE=DATE:20261126", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=4TH"])[0];
    expect(occurrences(tg, "2026-01-01", "2028-12-31")).toEqual(["2026-11-26", "2027-11-25", "2028-11-23"]);
  });

  it("shows all-day events for their whole length", () => {
    const long = ev(["UID:s", "SUMMARY:Season", "DTSTART;VALUE=DATE:20261201", "DTEND;VALUE=DATE:20270111"]);
    expect(times(long, "2027-01-09", "2027-01-12")).toEqual(["2027-01-09 all", "2027-01-10 all"]);
  });
});
