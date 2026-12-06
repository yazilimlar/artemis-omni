import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { issueSession } from "@/lib/mentor/session";
import {
  MAX_PAGES, SCOPES, allowedEmail, icalCalendarId, loadGoogle, authUrl, checkOAuthState, fromGoogle, gTime, googleConfig, idClaims, issueGoogleSession, newOAuthState, openToken, sealToken, verifyGoogleSession,
} from "@/lib/mentor/google";
import { googleFor, livePayload, signedIn } from "@/lib/mentor/live";
import { NextRequest } from "next/server";

// Sign in with Google for /go/mentor. Made-up client, secret and addresses; nothing real is in the repo.
const ENV = { MENTOR_GOOGLE_CLIENT_ID: "client-123.apps.googleusercontent.com", MENTOR_GOOGLE_CLIENT_SECRET: "made-up-secret", MENTOR_GOOGLE_EMAILS: " Owner@Example.com, ,second@example.org " };
const C = googleConfig(ENV)!;
const jwt = (claims: object) => `x.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.y`;
const good = { iss: "https://accounts.google.com", aud: C.clientId, exp: Math.floor(Date.now() / 1000) + 600, email: "owner@example.com", email_verified: true };

describe("Google sign-in settings and sessions", () => {
  it("needs all three settings, and reads the allowed list in lower case", () => {
    expect(C.allowed).toEqual(["owner@example.com", "second@example.org"]);
    expect(googleConfig({ ...ENV, MENTOR_GOOGLE_EMAILS: "" })).toBeNull();
    expect(googleConfig({ ...ENV, MENTOR_GOOGLE_CLIENT_SECRET: undefined })).toBeNull();
    expect(googleConfig({})).toBeNull();
  });
  it("signs a Google session that ends when the secret or the allowed list changes", () => {
    const s = issueGoogleSession(C);
    expect(verifyGoogleSession(s, C)).toBe(true);
    expect(verifyGoogleSession(s, googleConfig({ ...ENV, MENTOR_GOOGLE_EMAILS: "owner@example.com" }))).toBe(false);
    expect(verifyGoogleSession(s, googleConfig({ ...ENV, MENTOR_GOOGLE_CLIENT_SECRET: "other" }))).toBe(false);
    expect(verifyGoogleSession(s.replace(/.$/, (c) => (c === "A" ? "B" : "A")), C)).toBe(false);
    expect(signedIn(s, ENV)).toBe(true);
    expect(signedIn(s, {})).toBe(false);
    // the password still works beside it, and neither session opens the other's gate
    expect(signedIn(issueSession("correct horse battery staple"), { ...ENV, MENTOR_PASSWORD: "correct horse battery staple" })).toBe(true);
    expect(signedIn(issueSession("correct horse battery staple"), ENV)).toBe(false);
  });
  it("lets in only a verified address on the list, issued for this app", () => {
    expect(allowedEmail(idClaims(jwt(good)), C)).toBe("owner@example.com");
    expect(allowedEmail(idClaims(jwt({ ...good, email: "OWNER@example.com" })), C)).toBe("owner@example.com");
    expect(allowedEmail(idClaims(jwt({ ...good, email: "someone@example.com" })), C)).toBeNull();
    expect(allowedEmail(idClaims(jwt({ ...good, email_verified: false })), C)).toBeNull();
    expect(allowedEmail(idClaims(jwt({ ...good, aud: "another-app" })), C)).toBeNull();
    expect(allowedEmail(idClaims(jwt({ ...good, iss: "https://evil.example" })), C)).toBeNull();
    expect(allowedEmail(idClaims(jwt({ ...good, exp: 1 })), C)).toBeNull();
    expect(allowedEmail(idClaims("not-a-token"), C)).toBeNull();
  });
});

describe("the sign-in round trip", () => {
  it("asks Google for read-only calendar access with PKCE and a state", () => {
    const st = newOAuthState();
    const u = new URL(authUrl(C, "https://artemis.example/go/mentor/google/callback", st.state, st.challenge));
    expect(u.origin + u.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(u.searchParams.get("scope")).toBe(SCOPES.join(" "));
    expect(SCOPES).toContain("https://www.googleapis.com/auth/calendar.readonly");
    expect(SCOPES.join(" ")).not.toMatch(/calendar(\.events)?($| )/); // never the read-write scopes
    expect(u.searchParams.get("code_challenge_method")).toBe("S256");
    expect(u.searchParams.get("code_challenge")).toBe(createHash("sha256").update(st.verifier).digest("base64url"));
    expect(u.searchParams.get("state")).toBe(st.state);
    expect(u.searchParams.get("redirect_uri")).toBe("https://artemis.example/go/mentor/google/callback");
  });
  it("accepts a return only with the state this browser started", () => {
    const st = newOAuthState();
    expect(checkOAuthState(st.cookie, st.state)).toBe(st.verifier);
    expect(checkOAuthState(st.cookie, newOAuthState().state)).toBeNull();
    expect(checkOAuthState(undefined, st.state)).toBeNull();
    expect(checkOAuthState(st.cookie, null)).toBeNull();
  });
  it("keeps the Google token sealed, bound to its account and its own session", () => {
    const gs = issueGoogleSession(C), exp = Number(gs.split(".")[1]);
    const sealed = sealToken(C, "1//refresh-token-made-up", "owner@example.com", exp);
    expect(sealed).not.toContain("refresh");
    expect(openToken(C, sealed, gs)).toBe("1//refresh-token-made-up");
    expect(openToken(googleConfig({ ...ENV, MENTOR_GOOGLE_CLIENT_SECRET: "other" }), sealed, gs)).toBeNull();
    expect(openToken(C, sealed.replace(/\.(.)/, (_, c) => `.${c === "A" ? "B" : "A"}`), gs)).toBeNull();
    // a saved token replayed beside a newer session, after its session ended, or for an account taken off the list stays shut
    expect(openToken(C, sealed, issueGoogleSession(C, Date.now() + 5000))).toBeNull();
    expect(openToken(C, sealed, gs, exp + 1)).toBeNull();
    expect(openToken(googleConfig({ ...ENV, MENTOR_GOOGLE_EMAILS: "second@example.org" }), sealed, gs)).toBeNull();
    const jar = (tok?: string, session?: string) => ({ get: (n: string) => (n === "mentor_gtok" && tok ? { value: tok } : n === "mentor_session" && session ? { value: session } : undefined) });
    expect(googleFor(jar(sealed, gs), ENV)?.refreshToken).toBe("1//refresh-token-made-up");
    expect(googleFor(jar(undefined, gs), ENV)).toBeNull();
    expect(googleFor(jar(sealed, gs), {})).toBeNull();
    // only a live Google session may use the token: not a password session, not one ended by a change to the list
    const PWENV = { ...ENV, MENTOR_PASSWORD: "correct horse battery staple" };
    expect(googleFor(jar(sealed, issueSession("correct horse battery staple")), PWENV)).toBeNull();
    expect(googleFor(jar(sealed), ENV)).toBeNull();
    expect(googleFor(jar(sealed, gs), { ...ENV, MENTOR_GOOGLE_EMAILS: "owner@example.com" })).toBeNull();
  });
  it("sends a return without a matching state back to the gate with no session", async () => {
    const keep = { ...process.env };
    Object.assign(process.env, ENV);
    try {
      const cb = await import("@/app/go/mentor/google/callback/route");
      const r = await cb.GET(new NextRequest("https://artemis.example/go/mentor/google/callback?code=abc&state=forged"));
      expect(r.status).toBe(303);
      expect(r.headers.get("location")).toBe("https://artemis.example/go/mentor?e=g1");
      expect(r.headers.get("set-cookie") ?? "").not.toMatch(/mentor_session=g\./);
      const start = await import("@/app/go/mentor/google/route");
      const s = await start.GET(new NextRequest("https://artemis.example/go/mentor/google"));
      expect(s.headers.get("location")).toMatch(/^https:\/\/accounts\.google\.com\/o\/oauth2\/v2\/auth\?/);
      expect(s.headers.get("set-cookie")).toMatch(/mentor_goauth=[A-Za-z0-9_-]{32}\.[A-Za-z0-9_-]{43};.*HttpOnly/i);
    } finally { for (const k of Object.keys(ENV)) if (!(k in keep)) delete process.env[k]; }
  });
});

describe("calendars read through Google", () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it("turns Google's entries into the same day-by-day payload as the iCal feeds", () => {
    expect(gTime({ dateTime: "2026-12-10T09:00:00-05:00" })).toEqual({ date: "2026-12-10", time: "14:00", tz: "UTC" });
    expect(gTime({ date: "2026-12-25" })).toEqual({ date: "2026-12-25", time: null, tz: null });
    const ev = fromGoogle([
      { id: "a", summary: "Site walk", location: "Pier 36", start: { dateTime: "2026-12-10T09:00:00-05:00" }, end: { dateTime: "2026-12-10T10:30:00-05:00" } },
      { id: "b", summary: "Holiday", start: { date: "2026-12-25" }, end: { date: "2026-12-26" } },
      { id: "c", summary: "Night pour", start: { dateTime: "2026-12-14T18:00:00-05:00" }, end: { dateTime: "2026-12-15T10:00:00-05:00" } },
      { id: "d", summary: "Gone", status: "cancelled", start: { dateTime: "2026-12-11T09:00:00-05:00" } },
    ], 0);
    const p = livePayload({ events: ev, feeds: [{ ok: true, label: "Work", kind: "google-api", events: 3 }], fetchedAt: new Date() }, "2026-12-01", "2026-12-31");
    expect(p.days["2026-12-10"]).toEqual([{ title: "Site walk", time: "09:00", end: "10:30", allDay: false, location: "Pier 36", mins: 90 }]);
    expect(p.days["2026-12-25"][0]).toMatchObject({ title: "Holiday", allDay: true });
    expect(p.days["2026-12-15"][0]).toMatchObject({ title: "Night pour", time: "00:00", end: "10:00", continued: true });
    expect(p.days["2026-12-11"]).toBeUndefined();
    expect(JSON.stringify(p)).not.toMatch(/uid|https?:\/\//i);
  });
  it("knows which Google calendar an iCal address belongs to, so it is not read twice", () => {
    expect(icalCalendarId(new URL("https://calendar.google.com/calendar/ical/owner%40example.com/private-abc/basic.ics"))).toBe("owner@example.com");
    expect(icalCalendarId(new URL("https://calendar.google.com/calendar/ical/abc%40group.calendar.google.com/public/basic.ics"))).toBe("abc@group.calendar.google.com");
    expect(icalCalendarId(new URL("https://example.com/ical/owner%40example.com/basic.ics"))).toBeNull();
  });
  it("reports a calendar cut off by the page budget, and survives a body that is not JSON", async () => {
    const page = (items: object[], next?: string) => new Response(JSON.stringify({ items, ...(next ? { nextPageToken: next } : {}) }), { status: 200 });
    let calls = 0;
    vi.stubGlobal("fetch", async (url: string) => {
      if (url.includes("/calendarList")) return new Response(JSON.stringify({ items: [{ id: "big@example.com", summary: "Big", primary: true }, { id: "odd@example.com", summary: "Odd", selected: true }] }));
      if (url.includes("odd%40example.com")) return new Response("not json", { status: 200 });
      calls++;
      return page([{ id: `e${calls}`, summary: "Entry", start: { dateTime: "2026-12-10T14:00:00Z" }, end: { dateTime: "2026-12-10T15:00:00Z" } }], "more");
    });
    const r = await loadGoogle("token", "2026-12-01", "2026-12-31");
    expect(calls).toBe(MAX_PAGES);
    expect(r.calendars.find((c) => c.label === "Big")).toMatchObject({ ok: false, incomplete: true, events: MAX_PAGES });
    expect(r.calendars.find((c) => c.label === "Odd")).toMatchObject({ ok: false, status: 0 });
    expect(r.events).toHaveLength(MAX_PAGES);
  });
  it("warns when more calendars are ticked than are read", async () => {
    const cals = Array.from({ length: 14 }, (_, i) => ({ id: `c${i}@example.com`, summary: `Cal ${i}`, selected: true }));
    vi.stubGlobal("fetch", async (url: string) => url.includes("/calendarList") ? new Response(JSON.stringify({ items: cals })) : new Response(JSON.stringify({ items: [] })));
    const r = await loadGoogle("token", "2026-12-01", "2026-12-31");
    expect(r.calendars).toHaveLength(12);
    expect(r.tooMany).toBe(true);
  });
  it("keeps the client secret and tokens out of the code and the browser", () => {
    for (const f of ["lib/mentor/google.ts", "app/go/mentor/google/route.ts", "app/go/mentor/google/callback/route.ts", "app/go/mentor/page.tsx"]) {
      const src = fs.readFileSync(f, "utf8");
      expect(src).not.toMatch(/GOCSPX-|apps\.googleusercontent\.com"/);
      expect(src).not.toMatch(/"use client"/);
    }
    const cal = fs.readFileSync("lib/mentor/fetch-calendar.ts", "utf8");
    expect(cal).not.toMatch(/console\.[a-z]+\([^)]*(refreshToken|token\b|summary)/);
  });
});
