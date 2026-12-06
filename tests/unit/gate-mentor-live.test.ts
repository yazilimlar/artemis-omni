import { describe, expect, it } from "vitest";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { issueSession } from "@/lib/mentor/session";
import { parseIcs } from "@/lib/mentor/ics";
import { APP_CSP, PRIVATE_HEADERS, livePayload, parseRange, signedIn } from "@/lib/mentor/live";
import { MENS_APP_HTML, MENS_APP_SHA256 } from "@/lib/mentor/mens/app-html.generated";
import { MENS_ANATOMY_JSON } from "@/lib/mentor/mens/anatomy.generated";
import { GUIDE_VERSION } from "@/lib/mentor/guide";
import { NextRequest } from "next/server";

// MENS v0.6 at /go/mentor: the page, its calendar days and its anatomy all sit behind the password.
// Made-up password and calendar; no real secret or event is in the repo.
const PW = "correct horse battery staple";
const ENV = { MENTOR_PASSWORD: PW };

describe("MENS live page gate", () => {
  it("accepts only a valid session for the configured password", () => {
    expect(signedIn(issueSession(PW), ENV)).toBe(true);
    expect(signedIn(undefined, ENV)).toBe(false);
    expect(signedIn(issueSession(PW), {})).toBe(false);
    expect(signedIn(issueSession(PW + "x"), ENV)).toBe(false);
  });
  it("checks the session before sending the page, the calendar or the anatomy", () => {
    for (const f of ["app/go/mentor/app/route.ts", "app/go/mentor/days/route.ts", "app/go/mentor/anatomy/route.ts"]) {
      const src = fs.readFileSync(f, "utf8");
      const gate = src.indexOf("if (!signedIn(cookieOf(request)))");
      expect(gate).toBeGreaterThan(0);
      for (const sensitive of ["MENS_APP_HTML, {", "await loadCalendar(", "MENS_ANATOMY_JSON, {"]) { const i = src.indexOf(sensitive); if (i >= 0) expect(gate).toBeLessThan(i); }
      expect(src).toContain("PRIVATE_HEADERS");
    }
    expect(PRIVATE_HEADERS["Cache-Control"]).toMatch(/private/);
    expect(PRIVATE_HEADERS["X-Robots-Tag"]).toMatch(/noindex/);
    expect(APP_CSP).toContain("frame-ancestors 'self'");
    expect(APP_CSP).toContain("connect-src 'self'");
  });
  it("answers a request without a session with a redirect or 401 and none of the page or anatomy", async () => {
    const prev = process.env.MENTOR_PASSWORD; process.env.MENTOR_PASSWORD = PW;
    try {
      const app = await import("@/app/go/mentor/app/route"), anat = await import("@/app/go/mentor/anatomy/route");
      const bare = (path: string, cookie?: string) => new NextRequest(`https://artemis.example${path}`, cookie ? { headers: { cookie: `mentor_session=${cookie}` } } : undefined);
      const r1 = await app.GET(bare("/go/mentor/app"));
      expect(r1.status).toBe(303);
      expect(r1.headers.get("location")).toBe("https://artemis.example/go/mentor");
      expect(await r1.text()).not.toContain("MENS · ATRIUM");
      const r2 = await anat.GET(bare("/go/mentor/anatomy", "1234567890123.forged"));
      expect(r2.status).toBe(401);
      expect(await r2.text()).not.toContain("Z-Anatomy");
      const ok = await app.GET(bare("/go/mentor/app", issueSession(PW)));
      expect(ok.status).toBe(200);
      expect(ok.headers.get("cache-control")).toMatch(/private, no-store/);
      expect(ok.headers.get("content-security-policy")).toContain("frame-ancestors 'self'");
      expect(await ok.text()).toBe(MENS_APP_HTML);
    } finally { if (prev === undefined) delete process.env.MENTOR_PASSWORD; else process.env.MENTOR_PASSWORD = prev; }
  });
  it("frames MENS only after the password check on /go/mentor", () => {
    const page = fs.readFileSync("app/go/mentor/page.tsx", "utf8");
    expect(page.indexOf("if (!signedIn(")).toBeGreaterThan(0);
    expect(page.indexOf("if (!signedIn(")).toBeLessThan(page.indexOf("<MensFrame"));
    expect(page).toContain("body:has(#mens-frame) > :not(main)"); // site header and footer leave the keyboard order behind the frame
  });
});

describe("calendar days for the page", () => {
  it("reads only sensible ranges", () => {
    expect(parseRange("2026-01-01", "2026-12-31")).toEqual({ from: "2026-01-01", to: "2026-12-31" });
    expect(parseRange("2026-12-31", "2026-01-01")).toBeNull();
    expect(parseRange("2026-01-01", "2027-06-01")).toBeNull();
    expect(parseRange("2026-02-30", "2026-03-01")).toBeNull();
    expect(parseRange(null, "2026-03-01")).toBeNull();
  });
  it("groups entries by New York date, drops ids and never carries an address", () => {
    const ics = ["BEGIN:VCALENDAR", "BEGIN:VEVENT", "UID:a1", "SUMMARY:Site walk", "LOCATION:Pier 36", "DTSTART:20261210T140000Z", "DTEND:20261210T153000Z", "END:VEVENT",
      "BEGIN:VEVENT", "UID:a2", "SUMMARY:Holiday", "DTSTART;VALUE=DATE:20261225", "DTEND;VALUE=DATE:20261226", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const p = livePayload({ events: parseIcs(ics).events, fetchedAt: new Date(Date.UTC(2026, 11, 6, 11, 5)),
      feeds: [{ ok: true, label: "Work", kind: "google-secret", events: 2 }, { ok: false, label: "calendar 2", kind: "google-public", problem: "not_found", status: 404 }] }, "2026-12-01", "2026-12-31");
    expect(p.days["2026-12-10"]).toEqual([{ title: "Site walk", time: "09:00", end: "10:30", allDay: false, location: "Pier 36", mins: 90 }]);
    expect(p.days["2026-12-25"][0]).toMatchObject({ title: "Holiday", allDay: true });
    expect(p.readAt).toBe("6:05 AM New York time");
    const two = livePayload({ events: parseIcs(["BEGIN:VCALENDAR", "BEGIN:VEVENT", "UID:b1", "SUMMARY:Night pour", "DTSTART:20261214T230000Z", "DTEND:20261215T150000Z", "END:VEVENT", "END:VCALENDAR"].join("\r\n")).events, fetchedAt: new Date(), feeds: [] }, "2026-12-01", "2026-12-31");
    expect(two.days["2026-12-14"][0]).toMatchObject({ time: "18:00", end: "10:00", endDate: "2026-12-15" });
    expect(two.days["2026-12-15"][0]).toMatchObject({ time: "00:00", end: "10:00", continued: true });
    const ev = (st: string, en: string) => parseIcs(["BEGIN:VCALENDAR", "BEGIN:VEVENT", "UID:b2", "SUMMARY:Shift", `DTSTART:${st}`, `DTEND:${en}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n")).events;
    const span = livePayload({ events: ev("20261231T230000Z", "20270101T150000Z"), fetchedAt: new Date(), feeds: [] }, "2027-01-01", "2027-12-31");
    expect(span.days["2027-01-01"][0]).toMatchObject({ time: "00:00", end: "10:00", continued: true }); // under way when the range starts
    const midnight = livePayload({ events: ev("20261214T140000Z", "20261215T050000Z"), fetchedAt: new Date(), feeds: [] }, "2026-12-01", "2026-12-31");
    expect(midnight.days["2026-12-15"]).toBeUndefined(); // ending at midnight leaves the next day free
    const floating = livePayload({ events: ev("20261207T090000", "20261208T100000"), fetchedAt: new Date(), feeds: [] }, "2026-12-01", "2026-12-31");
    expect(floating.days["2026-12-07"][0]).toMatchObject({ time: "09:00", end: "10:00", endDate: "2026-12-08" });
    expect(floating.days["2026-12-08"][0]).toMatchObject({ continued: true, end: "10:00" }); // floating times keep their end day
    const long = livePayload({ events: ev("20261201T140000Z", "20270115T150000Z"), fetchedAt: new Date(), feeds: [] }, "2027-01-01", "2027-12-31");
    expect(Object.keys(long.days).sort()).toEqual(Array.from({ length: 15 }, (_, i) => `2027-01-${String(i + 1).padStart(2, "0")}`)); // a booking longer than a month blocks every day it covers
    expect(long.days["2027-01-15"][0]).toMatchObject({ time: "00:00", end: "10:00", continued: true });
    const both = parseIcs(["BEGIN:VCALENDAR", "BEGIN:VEVENT", "UID:c1", "SUMMARY:Archive", "DTSTART:20200101T140000Z", "DTEND:20231231T150000Z", "END:VEVENT",
      "BEGIN:VEVENT", "UID:c2", "SUMMARY:Standup", "DTSTART:20240101T140000Z", "DTEND:20240101T143000Z", "RRULE:FREQ=DAILY", "END:VEVENT", "END:VCALENDAR"].join("\r\n")).events;
    const y27 = livePayload({ events: both, fetchedAt: new Date(), feeds: [] }, "2027-01-01", "2027-12-31");
    expect(Object.keys(y27.days)).toHaveLength(365); // an old long booking does not use up the daily series' budget
    expect(y27.days["2027-06-15"]).toEqual([expect.objectContaining({ title: "Standup", time: "10:00" })]);
    const fallback = livePayload({ events: ev("20261101T053000Z", "20261101T061500Z"), fetchedAt: new Date(), feeds: [] }, "2026-11-01", "2026-11-30");
    expect(fallback.days["2026-11-01"][0]).toMatchObject({ time: "01:30", end: "01:15", mins: 45 }); // the autumn hour repeats: the real length travels with it
    expect(fallback.days["2026-11-01"][0].endDate).toBeUndefined();
    expect(p.feeds[1]).toMatchObject({ ok: false, label: "calendar 2" });
    expect(p.feeds[1].advice).toMatch(/Secret address in iCal format/);
    expect(JSON.stringify(p)).not.toMatch(/uid|https?:\/\//i);
  });
});

describe("the built MENS page", () => {
  it("is the build of the current sources, with live settings on and the anatomy left out", () => {
    expect(createHash("sha256").update(MENS_APP_HTML, "utf8").digest("hex")).toBe(MENS_APP_SHA256);
    expect(MENS_APP_HTML).toContain('const LIVE = {"home":"/go/mentor","days":"/go/mentor/days","anatomy":"/go/mentor/anatomy"');
    expect(MENS_APP_HTML).toContain("const ANATOMY_INLINE = null;");
    expect(MENS_APP_HTML).toContain(GUIDE_VERSION);
    expect(MENS_APP_HTML).toContain("mens-workspace/0.6.0");
    expect(Buffer.byteLength(MENS_APP_HTML)).toBeLessThan(300_000);
    for (const ph of ["/*CORE*/", "/*ANAT*/", "/*GUIDE*/", "/*LIVE*/", "/*WORKSPACE*/", "/*WEXPORTS*/"]) expect(MENS_APP_HTML).not.toContain(ph);
  });
  it("holds no calendar address and none of the owner's events", () => {
    expect(MENS_APP_HTML).not.toMatch(/calendar\.google\.com|private-[a-f0-9]{8}/);
    expect(MENS_APP_HTML).not.toMatch(/\bOVERRIDES\s*=|\bEVENTS\s*=\s*\{/); // no hardcoded events or per-date texts
  });
  it("ships the anatomy as licensed, attributed data", () => {
    const a = JSON.parse(MENS_ANATOMY_JSON);
    expect(a.license).toBe("CC BY-SA 4.0");
    expect(a.attribution).toMatch(/Z-Anatomy/);
    expect(a.muscle && a.skin && a.heart).toBeTruthy();
  });
});
