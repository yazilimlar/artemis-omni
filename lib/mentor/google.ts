// Sign in with Google for /go/mentor, beside the password. Only the Google addresses the owner lists in
// MENTOR_GOOGLE_EMAILS get in; the client ID and secret live in Vercel, never in the repo. Once signed in, the
// owner's calendars are read through Google's Calendar API with a read-only scope, so secret iCal addresses
// become optional. Pure helpers plus three small fetches to Google; nothing personal is logged.
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { SESSION_MS } from "./session";
import { addDays, type IcsEvent, type IcsTime } from "./ics";

export const GOOGLE_ID_ENV = "MENTOR_GOOGLE_CLIENT_ID";
export const GOOGLE_SECRET_ENV = "MENTOR_GOOGLE_CLIENT_SECRET";
export const GOOGLE_EMAILS_ENV = "MENTOR_GOOGLE_EMAILS";
export const OAUTH_COOKIE = "mentor_goauth"; // state and PKCE verifier for one sign-in, ten minutes
export const TOKEN_COOKIE = "mentor_gtok"; // the Google refresh token, encrypted, for as long as the session
export const OAUTH_MS = 10 * 60 * 1000;
export const CALLBACK_PATH = "/go/mentor/google/callback";
export const SCOPES = ["openid", "email", "https://www.googleapis.com/auth/calendar.readonly"];
export const MAX_CALENDARS = 12;
export const MAX_PAGES = 10; // 2,500 entries a page
const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const API = "https://www.googleapis.com/calendar/v3";

export type GoogleConfig = { clientId: string; clientSecret: string; allowed: string[] };

/** The Google sign-in settings, or null when any of the three is missing (the Google button then stays hidden). */
export function googleConfig(env: Record<string, string | undefined> = process.env): GoogleConfig | null {
  const clientId = env[GOOGLE_ID_ENV]?.trim(), clientSecret = env[GOOGLE_SECRET_ENV]?.trim();
  const allowed = [...new Set((env[GOOGLE_EMAILS_ENV] ?? "").split(/[\s,;]+/).map((s) => s.trim().toLowerCase()).filter((s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)))].sort();
  return clientId && clientSecret && allowed.length ? { clientId, clientSecret, allowed } : null;
}

const sha = (s: string) => createHash("sha256").update(s, "utf8").digest();
const b64u = (b: Buffer) => b.toString("base64url");
// the session key covers the allowed list, so taking an address off the list ends its sessions
const sessionKey = (c: GoogleConfig) => sha(`mens-mentor-google-v1|${c.clientSecret}|${c.allowed.join(",")}`);
const signG = (c: GoogleConfig, exp: number) => createHmac("sha256", sessionKey(c)).update(`mentor-g|${exp}`).digest("base64url");

/** A Google session cookie value: "g.<expiry ms>.<HMAC>". */
export function issueGoogleSession(c: GoogleConfig, now = Date.now()): string {
  const exp = now + SESSION_MS;
  return `g.${exp}.${signG(c, exp)}`;
}
export function verifyGoogleSession(cookie: string | undefined, c: GoogleConfig | null, now = Date.now()): boolean {
  if (!cookie || !c) return false;
  const m = /^g\.(\d{13})\.([A-Za-z0-9_-]{43})$/.exec(cookie);
  if (!m) return false;
  const exp = Number(m[1]);
  if (!(exp > now) || exp - now > SESSION_MS) return false;
  const want = Buffer.from(signG(c, exp)), got = Buffer.from(m[2]);
  return want.length === got.length && timingSafeEqual(want, got);
}

// ---------- the sign-in round trip ----------
export function newOAuthState(): { state: string; verifier: string; challenge: string; cookie: string } {
  const state = b64u(randomBytes(24)), verifier = b64u(randomBytes(32));
  return { state, verifier, challenge: b64u(createHash("sha256").update(verifier).digest()), cookie: `${state}.${verifier}` };
}
/** The verifier for a returning state, or null when the state does not match the one this browser started. */
export function checkOAuthState(cookie: string | undefined, state: string | null): string | null {
  const m = cookie ? /^([A-Za-z0-9_-]{32})\.([A-Za-z0-9_-]{43})$/.exec(cookie) : null;
  if (!m || !state) return null;
  const a = Buffer.from(m[1]), b = Buffer.from(state);
  return a.length === b.length && timingSafeEqual(a, b) ? m[2] : null;
}
export function authUrl(c: GoogleConfig, redirectUri: string, state: string, challenge: string): string {
  const q = new URLSearchParams({
    client_id: c.clientId, redirect_uri: redirectUri, response_type: "code", scope: SCOPES.join(" "), state,
    code_challenge: challenge, code_challenge_method: "S256", access_type: "offline", prompt: "consent", include_granted_scopes: "true",
    ...(c.allowed.length === 1 ? { login_hint: c.allowed[0] } : {}),
  });
  return `${AUTH_URL}?${q}`;
}

export type IdClaims = { iss?: string; aud?: string; exp?: number; email?: string; email_verified?: boolean | string };
/** The ID token's claims, read without a signature check: it came straight from Google's token endpoint over TLS. */
export function idClaims(idToken: string): IdClaims | null {
  const part = idToken.split(".")[1];
  if (!part) return null;
  try { return JSON.parse(Buffer.from(part, "base64url").toString("utf8")) as IdClaims; } catch { return null; }
}
/** The signed-in address when Google vouches for it, it is meant for this app, and it is on the owner's list; else null. */
export function allowedEmail(cl: IdClaims | null, c: GoogleConfig, now = Date.now()): string | null {
  if (!cl || (cl.iss !== "https://accounts.google.com" && cl.iss !== "accounts.google.com") || cl.aud !== c.clientId) return null;
  if (!(typeof cl.exp === "number" && cl.exp * 1000 > now)) return null;
  if (!(cl.email_verified === true || cl.email_verified === "true") || typeof cl.email !== "string") return null;
  const email = cl.email.toLowerCase();
  return c.allowed.includes(email) ? email : null;
}

export async function exchangeCode(c: GoogleConfig, code: string, verifier: string, redirectUri: string): Promise<{ idToken: string; refreshToken: string | null; accessToken: string } | null> {
  const res = await fetch(TOKEN_URL, { method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000), headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: c.clientId, client_secret: c.clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code", code_verifier: verifier }) }).catch(() => null);
  if (!res || !res.ok) return null;
  const j = (await res.json().catch(() => null)) as { id_token?: string; refresh_token?: string; access_token?: string } | null;
  return j?.id_token && j.access_token ? { idToken: j.id_token, refreshToken: j.refresh_token ?? null, accessToken: j.access_token } : null;
}
export async function refreshAccess(c: GoogleConfig, refreshToken: string): Promise<string | null> {
  const res = await fetch(TOKEN_URL, { method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000), headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.clientId, client_secret: c.clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" }) }).catch(() => null);
  if (!res || !res.ok) return null;
  const j = (await res.json().catch(() => null)) as { access_token?: string } | null;
  return j?.access_token ?? null;
}

// ---------- the refresh token cookie (AES-256-GCM, key from the client secret) ----------
// The sealed value carries the account it belongs to and the expiry of the session it was issued with, so it opens
// only beside that very session cookie and only while that account is still on the allowed list.
const tokenKey = (c: GoogleConfig) => sha(`mens-mentor-gtok-v2|${c.clientSecret}`);
export const sessionExpiry = (cookie: string | undefined): number | null => { const m = cookie ? /^g\.(\d{13})\./.exec(cookie) : null; return m ? Number(m[1]) : null; };
export function sealToken(c: GoogleConfig, token: string, email: string, sessionExp: number): string {
  const iv = randomBytes(12), ci = createCipheriv("aes-256-gcm", tokenKey(c), iv);
  const body = Buffer.concat([ci.update(JSON.stringify({ t: token, e: email, x: sessionExp }), "utf8"), ci.final()]);
  return `${b64u(iv)}.${b64u(body)}.${b64u(ci.getAuthTag())}`;
}
/** The refresh token, only for the session it was issued with, before that session's expiry, for an account still allowed. */
export function openToken(c: GoogleConfig | null, sealed: string | undefined, sessionCookie: string | undefined, now = Date.now()): string | null {
  const m = sealed && c ? /^([A-Za-z0-9_-]{16})\.([A-Za-z0-9_-]{1,3072})\.([A-Za-z0-9_-]{22})$/.exec(sealed) : null;
  const exp = sessionExpiry(sessionCookie);
  if (!m || !c || exp === null) return null;
  try {
    const de = createDecipheriv("aes-256-gcm", tokenKey(c), Buffer.from(m[1], "base64url"));
    de.setAuthTag(Buffer.from(m[3], "base64url"));
    const v = JSON.parse(Buffer.concat([de.update(Buffer.from(m[2], "base64url")), de.final()]).toString("utf8")) as { t?: unknown; e?: unknown; x?: unknown };
    if (typeof v.t !== "string" || typeof v.e !== "string" || v.x !== exp || !(exp > now) || !c.allowed.includes(v.e)) return null;
    return v.t;
  } catch { return null; }
}

// ---------- calendars through the Calendar API ----------
export type GTime = { date?: string; dateTime?: string; timeZone?: string };
export type GEvent = { id?: string; summary?: string; location?: string; status?: string; start?: GTime; end?: GTime };

const pad = (n: number) => String(n).padStart(2, "0");
/** A Google start or end as the iCal parser would have read it: all-day dates stay dates, times become UTC instants. */
export function gTime(t: GTime | undefined): IcsTime | null {
  if (!t) return null;
  if (t.date && /^\d{4}-\d{2}-\d{2}$/.test(t.date)) return { date: t.date, time: null, tz: null };
  const ms = t.dateTime ? Date.parse(t.dateTime) : NaN;
  if (!Number.isFinite(ms)) return null;
  const d = new Date(ms);
  return { date: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`, time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`, tz: "UTC" };
}
/** Google's expanded events (singleEvents=true) as parsed iCal events, so the rest of MENS treats both sources alike. */
export function fromGoogle(items: GEvent[], calendar: number, source?: string): IcsEvent[] {
  const out: IcsEvent[] = [];
  for (const it of items) {
    const start = gTime(it.start);
    if (!start || it.status === "cancelled") continue;
    out.push({ uid: `g${calendar}|${it.id ?? out.length}`, title: (it.summary ?? "").trim() || "(busy)", location: (it.location ?? "").trim(), start, end: gTime(it.end),
      rrule: null, exdates: [], recurrenceId: null, cancelled: false, ...(source ? { source } : {}) });
  }
  return out;
}

type GCal = { id: string; summary?: string; summaryOverride?: string; primary?: boolean; selected?: boolean; hidden?: boolean };
const get = async <T>(url: string, token: string): Promise<{ ok: true; data: T } | { ok: false; status: number }> => {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000), headers: { Authorization: `Bearer ${token}` } }).catch(() => null);
  if (!res) return { ok: false, status: 0 };
  if (!res.ok) return { ok: false, status: res.status };
  try { return { ok: true, data: (await res.json()) as T }; } catch { return { ok: false, status: 0 }; } // a body cut off by the timeout, or not JSON
};

export type GoogleLoad = {
  events: IcsEvent[]; // each uid starts "g<i>|", i being the calendar's place in `calendars`
  calendars: { id: string; label: string; ok: boolean; events: number; status?: number; incomplete?: boolean }[];
  problem?: "expired" | "denied" | "unreachable";
  tooMany?: boolean; // more calendars are ticked than are read, or the list ran past its pages
};
export const LIST_PAGES = 4;
/** The calendars shown in the owner's Google Calendar (the primary one and any ticked in the side list), for [from, to]. */
export async function loadGoogle(accessToken: string, from: string, to: string): Promise<GoogleLoad> {
  const all: GCal[] = [];
  let listPage: string | undefined, listMore = false;
  for (let n = 0; n < LIST_PAGES; n++) {
    const list = await get<{ items?: GCal[]; nextPageToken?: string }>(`${API}/users/me/calendarList?minAccessRole=reader&maxResults=250${listPage ? `&pageToken=${encodeURIComponent(listPage)}` : ""}`, accessToken);
    if (!list.ok) return { events: [], calendars: [], problem: list.status === 401 ? "expired" : list.status === 403 ? "denied" : "unreachable" };
    for (const c of list.data.items ?? []) all.push(c);
    listPage = list.data.nextPageToken;
    if (!listPage) break;
  }
  if (listPage) listMore = true;
  const shown = all.filter((c) => !c.hidden && (c.primary || c.selected));
  const cals = shown.slice(0, MAX_CALENDARS);
  // overlapping entries are returned too: Google matches on the end being after timeMin
  const timeMin = `${addDays(from, -1)}T00:00:00Z`, timeMax = `${addDays(to, 2)}T00:00:00Z`;
  const got = await Promise.all(cals.map(async (c, i) => {
    const label = (c.summaryOverride || c.summary || `calendar ${i + 1}`).slice(0, 60);
    const items: GEvent[] = [];
    let page: string | undefined;
    for (let n = 0; n < MAX_PAGES; n++) {
      const q = new URLSearchParams({ singleEvents: "true", orderBy: "startTime", timeMin, timeMax, maxResults: "2500", fields: "items(id,summary,location,status,start,end),nextPageToken", ...(page ? { pageToken: page } : {}) });
      const r = await get<{ items?: GEvent[]; nextPageToken?: string }>(`${API}/calendars/${encodeURIComponent(c.id)}/events?${q}`, accessToken);
      if (!r.ok) return { id: c.id, label, ok: false, status: r.status, items: [] as GEvent[], incomplete: false };
      for (const it of r.data.items ?? []) items.push(it);
      page = r.data.nextPageToken;
      if (!page) break;
    }
    // more pages than the budget: keep what was read, but say the calendar is incomplete rather than read
    return { id: c.id, label, ok: !page, items, incomplete: !!page };
  }));
  const many = got.length > 1, events: IcsEvent[] = [];
  got.forEach((g, i) => { for (const e of fromGoogle(g.items, i, many ? g.label : undefined)) events.push(e); }); // no spread: tens of thousands of entries
  return { events, calendars: got.map((g) => ({ id: g.id, label: g.label, ok: g.ok, events: fromGoogle(g.items, 0).length, ...(g.incomplete ? { incomplete: true } : g.ok ? {} : { status: g.status }) })),
    ...(listMore || shown.length > cals.length ? { tooMany: true } : {}) };
}

/** The calendar an iCal address belongs to, for a Google address (…/calendar/ical/<calendar id>/private-…/basic.ics); else null. */
export function icalCalendarId(u: URL): string | null {
  if (!/(^|\.)google\.com$/i.test(u.hostname)) return null;
  const m = /\/ical\/([^/]+)\//i.exec(u.pathname);
  if (!m) return null;
  try { return decodeURIComponent(m[1]).toLowerCase(); } catch { return null; }
}
