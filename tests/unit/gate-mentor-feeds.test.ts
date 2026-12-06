import { describe, expect, it } from "vitest";
import { feedAdvice, feedKind, feedLabel, feedList } from "@/lib/mentor/feeds";
import { calendarIndex, parseIcs } from "@/lib/mentor/ics";

// /go/mentor feeds: reading MENTOR_ICS_URL and reading a Google-style feed. All addresses and events here are made up.
const SECRET = "https://calendar.google.com/calendar/ical/someone%40example.com/private-0123456789abcdef0123456789abcdef/basic.ics";
const PUBLIC = "https://calendar.google.com/calendar/ical/someone%40example.com/public/basic.ics";

describe("mentor feed addresses", () => {
  it("reads one or several addresses, strips quotes, turns webcal into https and drops duplicates", () => {
    expect(feedList(undefined)).toEqual({ urls: [], bad: 0 });
    expect(feedList(` "${SECRET}" `).urls.map(String)).toEqual([SECRET]);
    const many = feedList(`${SECRET},\n${PUBLIC.replace("https://", "webcal://")} ${SECRET}`);
    expect(many.urls.map(String)).toEqual([SECRET, PUBLIC]);
    expect(feedList("http://example.com/a.ics, notaurl").bad).toBe(2);
  });

  it("tells a secret iCal address from a public one and from a non-iCal Google link", () => {
    expect(feedKind(new URL(SECRET))).toBe("google-secret");
    expect(feedKind(new URL(PUBLIC))).toBe("google-public");
    expect(feedKind(new URL("https://calendar.google.com/calendar/embed?src=someone%40example.com"))).toBe("google-not-ical");
    expect(feedKind(new URL("https://calendar.google.com/calendar/u/0?cid=abc"))).toBe("google-not-ical");
    expect(feedKind(new URL("https://example.org/team.ics"))).toBe("ics");
  });

  it("names a feed by its calendar name and never by its address, and gives plain advice", () => {
    expect(feedLabel("BEGIN:VCALENDAR\r\nX-WR-CALNAME:Work\\, NYC\r\n", 0)).toBe("Work, NYC");
    expect(feedLabel("BEGIN:VCALENDAR\r\n", 2)).toBe("calendar 3");
    expect(feedAdvice({ ok: false, label: "x", kind: "google-public", problem: "not_found", status: 404 })).toMatch(/isn't public.*Secret address/);
    expect(feedAdvice({ ok: false, label: "x", kind: "google-not-ical", problem: "not_ical" })).toMatch(/basic\.ics/);
    for (const s of [SECRET, PUBLIC]) expect(feedAdvice({ ok: false, label: "x", kind: "google-secret", problem: "http_error", status: 500 })).not.toContain(s);
  });
});

describe("a Google-style feed", () => {
  // shaped like Google's export: VTIMEZONE block, folded lines, a 3-weekly Sunday series with renamed and cancelled instances
  const feed = [
    "BEGIN:VCALENDAR", "PRODID:-//Google Inc//Google Calendar 70.9054//EN", "VERSION:2.0", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:Family visits", "X-WR-TIMEZONE:America/New_York",
    "BEGIN:VTIMEZONE", "TZID:America/New_York", "X-LIC-LOCATION:America/New_York",
    "BEGIN:DAYLIGHT", "TZOFFSETFROM:-0500", "TZOFFSETTO:-0400", "TZNAME:EDT", "DTSTART:19700308T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "END:DAYLIGHT",
    "BEGIN:STANDARD", "TZOFFSETFROM:-0400", "TZOFFSETTO:-0500", "TZNAME:EST", "DTSTART:19701101T020000", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT", "DTSTART;TZID=America/New_York:20230205T100000", "DTEND;TZID=America/New_York:20230205T170000",
    "RRULE:FREQ=WEEKLY;WKST=SU;INTERVAL=3;BYDAY=SU", "DTSTAMP:20261206T050000Z", "UID:abc123@google.com",
    "CREATED:20230122T233421Z", "DESCRIPTION:A long description that Google folds across", " lines like this", "LAST-MODIFIED:20240915T133913Z",
    "SEQUENCE:0", "STATUS:CONFIRMED", "SUMMARY:Family visit", "TRANSP:OPAQUE",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:This is an event reminder", "TRIGGER:-P0DT0H30M0S", "END:VALARM", "END:VEVENT",
    "BEGIN:VEVENT", "DTSTART;TZID=America/New_York:20261213T100000", "DTEND;TZID=America/New_York:20261213T170000", "DTSTAMP:20261206T050000Z",
    "UID:abc123@google.com", "RECURRENCE-ID;TZID=America/New_York:20261213T100000", "SUMMARY:Family visit (A)", "STATUS:CONFIRMED", "END:VEVENT",
    "BEGIN:VEVENT", "DTSTAMP:20261206T050000Z", "UID:abc123@google.com", "RECURRENCE-ID;TZID=America/New_York:20261122T100000", "STATUS:CANCELLED", "END:VEVENT",
    "END:VCALENDAR", "",
  ].join("\r\n");

  it("shows the renamed December instance at 10:00 and keeps the series going into January", () => {
    expect(feedLabel(feed, 0)).toBe("Family visits");
    const { events } = parseIcs(feed);
    expect(events).toHaveLength(3);
    const idx = calendarIndex(events, "2026-11-30", "2027-01-10");
    expect(idx["2026-12-13"]).toEqual([expect.objectContaining({ title: "Family visit (A)", time: "10:00", end: "17:00" })]);
    expect(idx["2027-01-03"]).toEqual([expect.objectContaining({ title: "Family visit", time: "10:00" })]);
    expect(Object.keys(idx).sort()).toEqual(["2026-12-13", "2027-01-03"]);
    expect(calendarIndex(events, "2026-11-22", "2026-11-22")).toEqual({});
  });
});
