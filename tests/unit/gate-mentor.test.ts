import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { COOKIE_PATH, SESSION_MS, configuredPassword, issueSession, passwordMatches, verifySession } from "@/lib/mentor/session";
import { calendarIndex, occurrences, parseIcs, toNewYork } from "@/lib/mentor/ics";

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
    expect(page.indexOf("verifySession(")).toBeGreaterThan(0);
    expect(page.indexOf("verifySession(")).toBeLessThan(page.indexOf("await loadCalendar()"));
    expect(page).toContain("noIndex: true");
    for (const f of ["app/go/mentor/page.tsx", "lib/mentor/session.ts", "lib/mentor/fetch-calendar.ts", "app/go/mentor/login/route.ts"]) {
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
    expect(events.find((e) => e.uid === "a")!.start).toEqual({ date: "2026-12-22", time: "10:00" });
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
});
